import { test, expect, type Locator, type Page } from "@playwright/test";

const DEMO_PASSWORD = "GuardianDemo2026!";
const SOS_ACTION_TIMEOUT = 15_000;

async function loginAs(page: Page, email: string, expectedPath = "/") {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await Promise.all([
    page.waitForURL((url) => new URL(url).pathname === expectedPath, {
      timeout: 30_000,
    }),
    page.getByRole("button", { name: "Sign in", exact: true }).click(),
  ]);
}

/**
 * Clicks an action and waits for its POST response. Retries when the click is
 * lost to a live SSE re-render so the demo flow does not flake.
 */
async function clickAndAwaitPost(
  page: Page,
  locator: Locator,
  pathnamePattern: RegExp
) {
  let lastFailure = "no response";

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const responsePromise = page
      .waitForResponse(
        (response) =>
          response.request().method() === "POST" &&
          pathnamePattern.test(new URL(response.url()).pathname),
        { timeout: SOS_ACTION_TIMEOUT }
      )
      .catch(() => null);

    await locator.click();
    const response = await responsePromise;

    if (response?.ok()) return response;
    if (response) {
      lastFailure = `${response.status()} ${await response.text()}`;
    }

    // If the action already changed the UI, the POST succeeded but its
    // response was missed by the predicate.
    if (!(await locator.isVisible().catch(() => false))) return null;

    await page.waitForTimeout(750);
  }

  throw new Error(`POST action failed after retries: ${lastFailure}`);
}

/** Waits for a live SSE update, then reloads once as a reconnect fallback. */
async function expectWithReload(
  page: Page,
  locator: Locator,
  timeout = 20_000
) {
  try {
    await expect(locator).toBeVisible({ timeout });
  } catch {
    await page.reload();
    await expect(locator).toBeVisible({ timeout });
  }
}

test.describe.serial("GUARDIAN demo flows", () => {
  test("member SOS is accepted and resolved by a verified responder", async ({
    browser,
  }) => {
    const memberContext = await browser.newContext();
    const responderContext = await browser.newContext();
    const member = await memberContext.newPage();
    const responder = await responderContext.newPage();

    try {
      await loginAs(member, "user@guardian.local");
      await member.goto("/sos");

      const disclosure = member.getByRole("checkbox");
      await expect(disclosure).toBeVisible();
      await disclosure.check();

      const dispatchResponse = member.waitForResponse((response) => {
        const url = new URL(response.url());
        return (
          url.pathname === "/api/sos" &&
          response.request().method() === "POST"
        );
      });
      await member.getByRole("button", { name: /SOS NOW/ }).click();
      const dispatched = await dispatchResponse;
      expect(dispatched.status()).toBe(201);

      // The requester now sees the live session.
      await expect(
        member.getByRole("button", { name: "Mark Resolved (Stop Sharing)" })
      ).toBeVisible();

      await loginAs(responder, "responder@guardian.local");
      await responder.goto("/responder");

      const accept = responder.getByRole("button", {
        name: "Accept & View Location",
      });
      await expect(accept).toBeVisible({ timeout: 30_000 });
      await clickAndAwaitPost(
        responder,
        accept,
        /^\/api\/sos\/[^/]+\/respond$/
      );

      // Server-side acceptance is reflected back to the requester via SSE.
      await expectWithReload(
        member,
        member.getByText(/Accepted by Verified Responder:/)
      );

      const startAssisting = responder.getByRole("button", {
        name: "Mark Assisting",
      });
      await expect(startAssisting).toBeVisible();
      await clickAndAwaitPost(
        responder,
        startAssisting,
        /^\/api\/sos\/[^/]+\/transition$/
      );

      const markSafe = responder.getByRole("button", {
        name: "Mark Safe / Resolved",
      });
      await expect(markSafe).toBeVisible();
      await clickAndAwaitPost(
        responder,
        markSafe,
        /^\/api\/sos\/[^/]+\/transition$/
      );

      // Resolving stops coordinate sharing and moves the session to history.
      await expectWithReload(
        member,
        member.getByText("Ended (Redacted)")
      );
    } finally {
      await memberContext.close();
      await responderContext.close();
    }
  });

  test("member report is triaged by a case handler", async ({ browser }) => {
    const memberContext = await browser.newContext();
    const handlerContext = await browser.newContext();
    const member = await memberContext.newPage();
    const handler = await handlerContext.newPage();

    try {
      await loginAs(member, "user@guardian.local");
      await member.goto("/report");

      const description =
        "E2E demo: repeated verbal harassment during a group study session.";
      await member.locator("textarea[required]").fill(description);
      await member.getByRole("button", { name: "Next", exact: true }).click();

      const stepTwoInputs = member.locator('input[type="text"][required]');
      await expect(stepTwoInputs).toHaveCount(2);
      await stepTwoInputs.nth(0).fill("Today, 10:30");
      await stepTwoInputs.nth(1).fill("Library study room");
      await member.getByRole("button", { name: "Next", exact: true }).click();

      await member
        .getByRole("button", {
          name: /identity visible to authorized case staff/i,
        })
        .click();
      await member.getByRole("checkbox").check();
      await member.getByRole("button", { name: "Review Report" }).click();

      await member
        .getByRole("button", { name: "Submit Confidential Report" })
        .click();

      const successStatus = member
        .getByRole("status")
        .filter({ hasText: "Report submitted safely" });
      await expect(successStatus).toBeVisible();

      const trackingCode = (
        await successStatus.locator("code").textContent()
      )?.trim();
      expect(trackingCode).toMatch(/^GRD-/);

      await loginAs(handler, "handler@guardian.local", "/cases");

      const caseButton = handler.getByRole("button", {
        name: new RegExp(trackingCode!),
      });
      await expect(caseButton).toBeVisible();
      await caseButton.click();

      const followUp = `E2E follow-up ${Date.now()}: check in with the reporter tomorrow.`;
      await handler
        .getByPlaceholder(
          "Scheduled confidential intake meeting and safety accompaniment..."
        )
        .fill(followUp);
      await handler.getByRole("button", { name: "Save Case Update" }).click();
      await expect(handler.getByText(followUp)).toBeVisible();
    } finally {
      await memberContext.close();
      await handlerContext.close();
    }
  });

  test("education library shows articles, YouTube resources, and contributor guidance", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: /Learn through articles and videos|Belajar lewat artikel dan video/i })).toBeVisible();
    await expect(page.getByText(/Recognize bullying and protect yourself|Mengenali perundungan dan menjaga diri/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Find on YouTube|Cari video YouTube/i }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Suggest an education resource|Usulkan materi edukasi/i })).toBeVisible();
    await expect(page.getByText(/How to get a YouTube video link|Cara mendapatkan link video YouTube/i)).toHaveCount(0);
    const contributionSection = page.locator("#contribute-education");
    await expect(contributionSection.getByRole("link", { name: /^(Sign in|Masuk)$/i })).toBeVisible();
    await expect(contributionSection.getByText(/to suggest an article|untuk mengusulkan artikel/i)).toBeVisible();
    await loginAs(page, "superadmin@guardian.local", "/admin");
    await page.goto("/learn");
    await expect(
      page.locator("select").first().locator("option[value='VIDEO']")
    ).toHaveCount(1);
    await page.locator("select").first().selectOption("VIDEO");
    await expect(page.getByText(/How to get a YouTube video link|Cara mendapatkan link video YouTube/i)).toBeVisible();
    await expect(page.getByText(/This decides which learning tab|Pilihan ini menentukan tab edukasi/i)).toBeVisible();
    await page.goto("/admin/education/moderation");
    await expect(
      page.getByRole("heading", {
        name: /Add education material|Tambah materi edukasi/i,
      })
    ).toBeVisible();
    const adminResourceType = page.getByLabel(/Resource type|Jenis materi/i);
    await expect(
      adminResourceType.locator("option[value='VIDEO']")
    ).toHaveCount(1);
    await adminResourceType.selectOption("VIDEO");
    await expect(
      page.getByLabel(/YouTube video link|Link video YouTube/i)
    ).toBeVisible();
    await adminResourceType.selectOption("ARTICLE");
    const submittedTitle = `E2E Admin contribution ${Date.now()}`;
    await page.getByLabel(/Judul|Title/i).fill(submittedTitle);
    await page.getByLabel(/Ringkasan|Summary/i).fill(
      "Panduan singkat untuk membantu saksi perundungan bertindak dengan aman."
    );
    await page.getByLabel(/Article body \(at least 80 characters\)|Isi artikel \(minimal 80 karakter\)/i).fill(
      "Materi demonstrasi ini menjelaskan langkah aman untuk mencari bantuan dan menyimpan bukti tanpa melakukan konfrontasi langsung."
    );
    await page.getByRole("button", { name: /Kirim untuk verifikasi|Submit for review/i }).click();
    await expect(
      page.locator("#contribute-education").getByRole("status")
    ).toContainText(
      /Materi dikirim dan menunggu verifikasi|Material submitted and awaiting review/i
    );
    await expect(page.getByText(submittedTitle)).toBeVisible();
  });

  test("admin navigation separates community and platform dashboards", async ({ browser }) => {
    const communityAdmin = await browser.newPage();
    const superAdmin = await browser.newPage();

    try {
      await loginAs(communityAdmin, "admin@guardian.local", "/admin/community");
      await expect(
        communityAdmin.getByRole("heading", {
          name: /Campus Main Support Circle/i,
        })
      ).toBeVisible();
      await expect(
        communityAdmin.getByRole("navigation", {
          name: /Admin workspace navigation|Navigasi ruang kerja admin/i,
        })
      ).toBeVisible();
      await expect(
        communityAdmin.getByRole("link", {
          name: /Public community page|Halaman komunitas publik/i,
        })
      ).toBeVisible();
      await communityAdmin.getByRole("link", {
        name: /Public community page|Halaman komunitas publik/i,
      }).click();
      await expect(communityAdmin).toHaveURL(/\/community$/);
      await communityAdmin.goto("/admin");
      await expect(communityAdmin).toHaveURL(/\/admin\/community$/);

      const communityNav = communityAdmin.getByRole("navigation", {
        name: /Admin workspace navigation|Navigasi ruang kerja admin/i,
      });
      await expect(
        communityNav.getByRole("link", {
          name: /Community activities|Kegiatan komunitas/i,
        })
      ).toHaveAttribute("href", "/admin/community/activities");
      await expect(
        communityNav.getByRole("link", { name: /Community members|Anggota komunitas/i })
      ).toHaveAttribute("href", "/admin/community/members");
      await expect(
        communityNav.getByRole("link", { name: /Case Triage|Kelola Kasus/i })
      ).toHaveCount(0);
      await expect(
        communityNav.getByRole("link", { name: /Education moderation|Moderasi materi/i })
      ).toHaveCount(0);
      await communityNav.getByRole("link", { name: /Community members|Anggota komunitas/i }).click();
      await expect(communityAdmin).toHaveURL(/\/admin\/community\/members$/);
      await expect(
        communityAdmin.getByRole("heading", {
          name: /Campus Main Support Circle/i,
        })
      ).toBeVisible();
      await communityNav.getByRole("link", { name: /Community activities|Kegiatan komunitas/i }).click();
      await expect(communityAdmin).toHaveURL(/\/admin\/community\/activities$/);
      await expect(
        communityAdmin.getByRole("heading", {
          name: /Manage community activities|Kelola kegiatan komunitas/i,
        })
      ).toBeVisible();

      await loginAs(superAdmin, "superadmin@guardian.local", "/admin");
      await expect(
        superAdmin.getByRole("heading", {
          name: /Good morning, Super Admin|Selamat datang, Super Admin/i,
        })
      ).toBeVisible();
      await expect(superAdmin.getByRole("link", { name: /Cases & follow-up|Kasus & tindak lanjut/i })).toBeVisible();
      await expect(superAdmin.getByRole("link", { name: /Support facilities|Fasilitas bantuan/i })).toBeVisible();
      await expect(superAdmin.getByRole("link", { name: /All communities|Semua komunitas/i }).first()).toBeVisible();
      const superAdminNav = superAdmin.getByRole("navigation", {
        name: /Admin workspace navigation|Navigasi ruang kerja admin/i,
      });
      await expect(
        superAdminNav.getByRole("link", {
          name: /Case Triage|Kelola Kasus/i,
        })
      ).toHaveAttribute("href", "/admin/cases");
      await expect(
        superAdminNav.getByRole("link", {
          name: /Education moderation|Moderasi materi/i,
        })
      ).toHaveAttribute("href", "/admin/education/moderation");
      await expect(
        superAdminNav.getByRole("link", {
          name: /Community proposals|Proposal komunitas/i,
        })
      ).toHaveAttribute("href", "/admin/community/proposals");
      await expect(
        superAdminNav.getByRole("link", {
          name: /Responder review|Verifikasi responder/i,
        })
      ).toHaveAttribute("href", "/admin/responders");
      await superAdminNav.getByRole("link", {
        name: /Responder review|Verifikasi responder/i,
      }).click();
      await expect(superAdmin).toHaveURL(/\/admin\/responders$/);
      await expect(
        superAdmin.getByRole("heading", {
          name: /Responder verification|Verifikasi responder/i,
          level: 1,
        })
      ).toBeVisible();
      await superAdminNav.getByRole("link", { name: /^Dashboard$/i }).click();
      await expect(superAdmin).toHaveURL(/\/admin$/);
      await expect(
        superAdmin.getByRole("heading", {
          name: /Good morning, Super Admin|Selamat datang, Super Admin/i,
        })
      ).toBeVisible();
      await expect(superAdmin.getByRole("link", { name: /Public site|Situs publik/i })).toBeVisible();
      const logRows = superAdmin.locator("#audit-log tbody tr");
      await expect.poll(() => logRows.count()).toBeGreaterThan(0);
      expect(await logRows.count()).toBeLessThanOrEqual(10);
    } finally {
      await communityAdmin.close();
      await superAdmin.close();
    }
  });

  test("members can join and leave an approved support community", async ({ page }) => {
    await loginAs(page, "user@guardian.local");
    await page.goto("/communities");

    const communityCard = page
      .locator("article")
      .filter({ hasText: "Campus Main Support Circle" });
    await expect(communityCard).toBeVisible();
    const membershipButton = communityCard.getByRole("button", {
      name: /Leave community|Keluar dari komunitas/i,
    });
    await expect(membershipButton).toBeVisible();
    await membershipButton.click();
    await expect(
      communityCard.getByRole("button", { name: /Join community|Gabung komunitas/i })
    ).toBeVisible();

    await communityCard
      .getByRole("button", { name: /Join community|Gabung komunitas/i })
      .click();
    await expect(
      communityCard.getByRole("button", { name: /Leave community|Keluar dari komunitas/i })
    ).toBeVisible();
  });
});
