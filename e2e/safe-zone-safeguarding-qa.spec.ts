import { test, expect, type Page } from "@playwright/test";

const DEMO_PASSWORD = "GuardianDemo2026!";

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

test.describe.serial("GUARDIAN Safe Zone issues, Safeguarding & Failure QA", () => {
  test("Safe Zone inaccuracy report lifecycle (submit, flag in modal dialog, moderate & remove)", async ({
    browser,
  }) => {
    const memberCtx = await browser.newContext();
    const adminCtx = await browser.newContext();
    const member = await memberCtx.newPage();
    const admin = await adminCtx.newPage();
    const facilityName = `QA Pos Aman ${Date.now()}`;

    try {
      await loginAs(member, "user@guardian.local");
      await member.goto("/safe-zone");

      const suggestSection = member
        .locator("section")
        .filter({ hasText: /Suggest a facility|Usulkan fasilitas/i });
      await suggestSection
        .getByLabel(/Facility name|Nama fasilitas/i)
        .fill(facilityName);
      await suggestSection
        .getByLabel(/Address and area|Alamat dan area/i)
        .fill("Jl. Dago No. 55, Bandung");
      await suggestSection
        .getByLabel(/Phone|Telepon/i)
        .fill("022-5550199");
      await suggestSection
        .getByLabel(/Operating hours|Jam layanan/i)
        .fill("08:00 - 17:00");
      await suggestSection
        .getByLabel(/Source name|Nama sumber/i)
        .fill("Portal Kota Bandung");
      await suggestSection
        .getByLabel(/Source URL|URL sumber/i)
        .fill("https://example.org/pos-aman-qa");
      await suggestSection
        .getByRole("button", { name: /Submit for review|Kirim untuk ditinjau/i })
        .click();

      await expect(
        suggestSection.getByRole("status")
      ).toContainText(/queued|antrean/i);

      await loginAs(admin, "superadmin@guardian.local", "/admin");
      await admin.goto("/admin/safe-zones");

      const adminCard = admin
        .locator("article")
        .filter({ hasText: facilityName });
      await expect(adminCard).toBeVisible();
      await adminCard
        .getByRole("button", { name: /Verify and publish|Verifikasi dan publikasikan/i })
        .click();
      await expect(admin.getByRole("status")).toContainText(
        /Facility update saved|Perubahan fasilitas berhasil disimpan/i
      );

      // Member sees verified facility with one-tap tel link & reports inaccuracy via native <dialog>
      await member.reload();
      const publicCard = member
        .locator("article")
        .filter({ hasText: facilityName });
      await expect(publicCard).toBeVisible();
      await expect(publicCard.locator('a[href="tel:0225550199"]')).toBeVisible();

      await publicCard
        .getByRole("button", {
          name: new RegExp(`Report inaccurate info.*${facilityName}|Laporkan info salah.*${facilityName}`, "i"),
        })
        .click();

      const dialog = member.locator("dialog[open]");
      await expect(dialog).toBeVisible();
      await dialog
        .getByLabel(/What information is inaccurate|Jenis masalah informasi/i)
        .selectOption("CLOSED_PERMANENTLY");
      await dialog
        .getByLabel(/Describe what changed|Jelaskan kondisi terbaru/i)
        .fill("Lokasi pos sudah tutup permanen dan nomor tidak aktif lagi.");
      await dialog
        .getByLabel(/Suggested correction|Saran perbaikan/i)
        .fill("Alihkan ke Puskesmas terdekat");
      await dialog
        .getByRole("button", { name: /Submit inaccuracy report|Kirim laporan informasi/i })
        .click();

      await expect(dialog).toHaveCount(0);
      await expect(
        member.getByText(/Under re-verification|Info sedang ditinjau ulang/i).first()
      ).toBeVisible();

      // Super Admin filters flagged locations, resolves and removes facility from public directory
      await admin.reload();
      await admin
        .getByRole("button", { name: /Flagged issues|Ada laporan info salah/i })
        .click();
      const flaggedCard = admin
        .locator("article")
        .filter({ hasText: facilityName });
      await expect(flaggedCard).toBeVisible();
      await flaggedCard
        .getByLabel(/Issue moderation note|Catatan moderasi laporan/i)
        .fill("Verified closed by team; removing from public listing.");
      await flaggedCard
        .getByRole("button", { name: /Resolve & remove from public|Selesai & cabut dari publik/i })
        .click();

      await expect(admin.getByRole("status")).toContainText(
        /Inaccuracy report moderation saved|Moderasi laporan informasi berhasil disimpan/i
      );

      await member.reload();
      await expect(
        member.locator("article").filter({ hasText: facilityName })
      ).toHaveCount(0);
    } finally {
      await memberCtx.close();
      await adminCtx.close();
    }
  });

  test("Safeguarding Protocol page renders bilingual sections, role table, and accessible accordion", async ({
    page,
  }) => {
    await page.goto("/");
    const safeguardingNavLink = page
      .getByRole("link", { name: /Safeguarding|Protokol Perlindungan/i })
      .first();
    await expect(safeguardingNavLink).toBeVisible();
    await safeguardingNavLink.click();
    await expect(page).toHaveURL(/\/safeguarding$/);

    await expect(
      page.getByRole("heading", { level: 1, name: /Safeguarding Protocol/i })
    ).toBeVisible();
    await expect(page.locator("#minors-and-family")).toBeVisible();
    await expect(page.locator("#role-boundaries table")).toBeVisible();
    await expect(page.locator("#escalation")).toBeVisible();
    await expect(page.locator("#honest-boundaries")).toBeVisible();
    await expect(page.locator("#compliance")).toBeVisible();

    // Toggle second <details> accordion item cleanly
    const secondDetails = page.locator("#compliance details").nth(1);
    await expect(secondDetails).toHaveJSProperty("open", false);
    await secondDetails.locator("summary").click();
    await expect(secondDetails).toHaveJSProperty("open", true);

    // Switch language EN -> ID and verify localized safeguarding sections
    const langBtn = page.getByRole("button", {
      name: /Language|Bahasa/i,
    });
    if (await langBtn.isVisible()) {
      await langBtn.click();
      await expect(
        page.getByRole("heading", {
          name: /1\. Perlindungan Anak di Bawah Umur/i,
        })
      ).toBeVisible();
      // Restore back to EN for clean state
      await langBtn.click();
    }
  });

  test("Failure scenarios: GPS denied SOS -> UNANSWERED, Safe Zone offline cache, and offline mode alerts", async ({
    browser,
  }) => {
    // 1. Mock geolocation permission denial on SOS page -> falls back to MANUAL_APPROX -> UNANSWERED
    const sosCtx = await browser.newContext();
    await sosCtx.addInitScript(() => {
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: {
          getCurrentPosition: (_success: unknown, error: (err: { code: number; message: string }) => void) => {
            error({ code: 1, message: "User denied Geolocation" });
          },
          watchPosition: () => 0,
          clearWatch: () => {},
        },
      });
    });
    const page = await sosCtx.newPage();

    try {
      await loginAs(page, "user@guardian.local");
      await page.goto("/sos");

      await page
        .getByRole("button", {
          name: /Use Live Browser GPS|Gunakan GPS Perangkat/i,
        })
        .click();
      await expect(
        page.getByRole("alert").filter({ hasText: /GPS|permission|izin/i })
      ).toBeVisible();
      await expect(
        page.getByText(/MANUAL_APPROX|PATOKAN_MANUAL/).first()
      ).toBeVisible();

      await page.getByRole("checkbox").check();
      const sosResponsePromise = page.waitForResponse(
        (res) => new URL(res.url()).pathname === "/api/sos" && res.request().method() === "POST"
      );
      await page.getByRole("button", { name: /SOS NOW/i }).click();
      const sosRes = await sosResponsePromise;
      expect(sosRes.status()).toBe(201);

      await expect(
        page.getByText(/Unanswered|Belum Terjawab/i).first()
      ).toBeVisible();

      // Cancel active SOS so session state stays clean
      await page
        .getByRole("button", { name: /Cancel Alert|Batalkan Peringatan/i })
        .click();
      await expect(
        page.getByRole("button", { name: /SOS NOW/i })
      ).toBeVisible();

      // 2. Offline banner on /sos when browser goes offline
      await sosCtx.setOffline(true);
      await expect(
        page.getByRole("alert").filter({ hasText: /Offline|terputus/i })
      ).toBeVisible();
      await expect(
        page.locator('a[href="/offline-emergency.html"]')
      ).toBeVisible();
      await sosCtx.setOffline(false);

      // 3. Safe Zone offline cache fallback when /api/safe-zones fails
      await page.goto("/safe-zone");
      await expect(
        page.getByRole("heading", {
          name: /GUARDIAN-verified directory|Direktori terverifikasi GUARDIAN/i,
        })
      ).toBeVisible();
      await page.waitForFunction(
        () => Boolean(window.localStorage.getItem("guardian:safe-zone-cache:v1"))
      );

      await page.route("**/api/safe-zones", (route) => route.abort());
      await page.reload();
      await expect(
        page.getByRole("status").filter({ hasText: /cached offline directory|salinan direktori offline/i })
      ).toBeVisible();
      await page.unroute("**/api/safe-zones");

      // 4. Static offline emergency fallback page
      await page.goto("/offline-emergency.html");
      await expect(page.locator('a[href="tel:112"]')).toBeVisible();
      await expect(page.locator('a[href="tel:110"]')).toBeVisible();
      await expect(page.locator('a[href="tel:119"]')).toBeVisible();
      await expect(page.locator('a[href="tel:129"]')).toBeVisible();
    } finally {
      await sosCtx.close();
    }
  });

  test("Mobile responsiveness QA (375x812) has zero horizontal overflow and dialog fits viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });

    const routes = [
      "/",
      "/sos",
      "/safe-zone",
      "/safeguarding",
      "/support",
      "/offline-emergency.html",
    ];

    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(
        overflow.scrollWidth,
        `Horizontal overflow detected on ${route}`
      ).toBeLessThanOrEqual(overflow.innerWidth + 1);
    }

    // Verify Safe Zone modal <dialog> fits within 375px mobile viewport and Esc closes dialog without hiding screen
    await page.goto("/safe-zone");
    const reportBtn = page
      .getByRole("button", { name: /Report inaccurate info|Laporkan info salah/i })
      .first();
    await expect(reportBtn).toBeVisible();
    await reportBtn.click();

    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);

    // Pressing Escape twice rapidly while dialog is open should close dialog without triggering Hide Screen
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Restore GUARDIAN|Tampilkan kembali GUARDIAN/i })
    ).toHaveCount(0);
  });

  test("Security & resilience E2E: poisoned localStorage cache, non-admin admin-page guard, XSS escaping & zero runtime errors", async ({
    browser,
  }) => {
    const ctx = await browser.newContext();
    const adminCtx = await browser.newContext();
    const page = await ctx.newPage();
    const adminPage = await adminCtx.newPage();

    const pageErrors: string[] = [];
    const dialogTriggers: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    adminPage.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("dialog", (d) => {
      dialogTriggers.push(d.message());
      void d.dismiss();
    });
    adminPage.on("dialog", (d) => {
      dialogTriggers.push(d.message());
      void d.dismiss();
    });

    try {
      // 1. Online render across core routes produces zero uncaught page errors
      for (const route of ["/", "/safeguarding", "/safe-zone", "/sos", "/support"]) {
        await page.goto(route);
        await expect(page.locator("main").first()).toBeVisible();
      }

      // 2. Poisoned offline cache (missing optional fields + javascript: sourceUrl) never crashes or renders unsafe href
      await page.goto("/safe-zone");
      await page.evaluate(() => {
        window.localStorage.setItem(
          "guardian:safe-zone-cache:v1",
          JSON.stringify({
            updatedAt: new Date().toISOString(),
            locations: [
              {
                id: "poisoned-1",
                name: "Poisoned Offline Clinic",
                category: "HEALTHCARE",
                address: "Jl. Contoh No. 1",
                sourceName: "Poison Source",
                sourceUrl: "javascript:alert(1)",
              },
            ],
          })
        );
      });
      await page.route("**/api/safe-zones", (route) => route.abort());
      await page.reload();
      await expect(page.getByText("Poisoned Offline Clinic")).toBeVisible();
      await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
      await page.unroute("**/api/safe-zones");

      // 3. Non-admin member cannot view /admin/safe-zones queue
      await loginAs(page, "user@guardian.local");
      await page.goto("/admin/safe-zones");
      await expect(
        page.getByRole("heading", {
          name: /Restricted Access: Super Admin Only|Akses Terbatas: Khusus Super Admin/i,
        })
      ).toBeVisible();

      // 4. XSS payload inside Safe Zone inaccuracy report is safely escaped in Admin moderation queue
      const facilityName = `QA XSS Check ${Date.now()}`;
      await page.goto("/safe-zone");
      const suggestSection = page
        .locator("section")
        .filter({ hasText: /Suggest a facility|Usulkan fasilitas/i });
      await suggestSection
        .getByLabel(/Facility name|Nama fasilitas/i)
        .fill(facilityName);
      await suggestSection
        .getByLabel(/Address and area|Alamat dan area/i)
        .fill("Jl. Sukajadi No. 77, Bandung");
      await suggestSection
        .getByLabel(/Source name|Nama sumber/i)
        .fill("Dinkes Test");
      await suggestSection
        .getByLabel(/Source URL|URL sumber/i)
        .fill("https://example.org/xss-check");
      await suggestSection
        .getByRole("button", { name: /Submit for review|Kirim untuk ditinjau/i })
        .click();
      await expect(suggestSection.getByRole("status")).toBeVisible();

      await loginAs(adminPage, "superadmin@guardian.local", "/admin");
      await adminPage.goto("/admin/safe-zones");
      const cardToVerify = adminPage
        .locator("article")
        .filter({ hasText: facilityName });
      await expect(cardToVerify).toBeVisible();
      await cardToVerify
        .getByRole("button", { name: /Verify and publish|Verifikasi dan publikasikan/i })
        .click();
      await expect(adminPage.getByRole("status")).toBeVisible();

      await page.reload();
      const verifiedCard = page
        .locator("article")
        .filter({ hasText: facilityName });
      await expect(verifiedCard).toBeVisible();
      await verifiedCard
        .getByRole("button", {
          name: new RegExp(`Report inaccurate info.*${facilityName}|Laporkan info salah.*${facilityName}`, "i"),
        })
        .click();

      const dialog = page.locator("dialog[open]");
      const xssPayload = "<img src=x onerror=alert(1)> ' OR 1=1 --";
      await dialog
        .getByLabel(/Describe what changed|Jelaskan kondisi terbaru/i)
        .fill(xssPayload);
      await dialog
        .getByRole("button", { name: /Submit inaccuracy report|Kirim laporan informasi/i })
        .click();
      await expect(dialog).toHaveCount(0);

      await adminPage.reload();
      const flaggedCard = adminPage
        .locator("article")
        .filter({ hasText: facilityName });
      await expect(flaggedCard.getByText(xssPayload)).toBeVisible();

      // Clean up test facility cleanly
      await flaggedCard
        .getByRole("button", { name: /Resolve & remove from public|Selesai & cabut dari publik/i })
        .click();
      await expect(adminPage.getByRole("status")).toBeVisible();

      expect(pageErrors).toEqual([]);
      expect(dialogTriggers).toEqual([]);
    } finally {
      await ctx.close();
      await adminCtx.close();
    }
  });
});
