import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  console.log("Seeding GUARDIAN competition MVP database...");

  // 1. Demo accounts: everyone is a GUARDIAN member. Responder status is an
  // optional capability stored only in ResponderProfile (never in User.role).
  const users = [
    {
      email: "user@guardian.local",
      name: "Alya Pratama (GUARDIAN Member)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "pending.responder@guardian.local",
      name: "Bima Santoso (Applicant Member)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "responder@guardian.local",
      name: "Rina Kusuma (Verified Responder)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "responder2@guardian.local",
      name: "Damar Wijaya (Verified Escort)",
      role: "MEMBER",
      institutionScope: "GENERAL_COMMUNITY",
    },
    {
      email: "handler@guardian.local",
      name: "Dr. Sari Wibowo (Case Handler)",
      role: "CASE_HANDLER",
      institutionScope: "CAMPUS_MAIN",
    },
    {
      email: "admin@guardian.local",
      name: "Hendra Putra (Community Leader)",
      role: "COMMUNITY_LEADER",
      institutionScope: "CAMPUS_MAIN",
    },
    {
      email: "superadmin@guardian.local",
      name: "GUARDIAN Platform Super Admin",
      role: "SUPER_ADMIN",
      institutionScope: "GLOBAL",
    },
  ];

  const pwHash = hashPassword("GuardianDemo2026!");
  const userMap: Record<string, string> = {};

  for (const u of users) {
    const upserted = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, institutionScope: u.institutionScope },
      create: {
        email: u.email,
        name: u.name,
        passwordHash: pwHash,
        role: u.role,
        institutionScope: u.institutionScope,
      },
    });
    userMap[u.email] = upserted.id;
  }

  const existingDemoCommunity = await prisma.community.findUnique({
    where: { leaderId: userMap["admin@guardian.local"] },
    select: { id: true },
  });
  const demoCommunity = existingDemoCommunity
    ? await prisma.community.update({
        where: { id: existingDemoCommunity.id },
        data: {
          name: "Campus Main Support Circle",
          slug: "campus-main-support-circle",
          area: "Campus Main",
          proposal:
            "A peer-led support community focused on bullying prevention, safe bystander support, and referrals to trusted services.",
          leaderId: userMap["admin@guardian.local"],
          scope: "CAMPUS_MAIN",
          status: "ACTIVE",
        },
      })
    : await prisma.community.create({
        data: {
          name: "Campus Main Support Circle",
          slug: "campus-main-support-circle",
          area: "Campus Main",
          proposal:
            "A peer-led support community focused on bullying prevention, safe bystander support, and referrals to trusted services.",
          scope: "CAMPUS_MAIN",
          leaderId: userMap["admin@guardian.local"],
        },
      });
  await prisma.communityMembership.upsert({
    where: {
      communityId_userId: {
        communityId: demoCommunity.id,
        userId: userMap["admin@guardian.local"],
      },
    },
    update: { memberRole: "LEADER" },
    create: {
      communityId: demoCommunity.id,
      userId: userMap["admin@guardian.local"],
      memberRole: "LEADER",
    },
  });
  await prisma.communityMembership.upsert({
    where: {
      communityId_userId: {
        communityId: demoCommunity.id,
        userId: userMap["user@guardian.local"],
      },
    },
    update: { memberRole: "MEMBER" },
    create: {
      communityId: demoCommunity.id,
      userId: userMap["user@guardian.local"],
      memberRole: "MEMBER",
    },
  });

  // 2. Responder capability records (Campus main center ~ -6.200000, 106.816666)
  //    Only VERIFIED profiles may be available. Applicants accept ethics and
  //    safety protocol before entering PENDING review.
  const consentAt = new Date();

  await prisma.responderProfile.upsert({
    where: { userId: userMap["pending.responder@guardian.local"] },
    update: {
      verificationStatus: "PENDING",
      isAvailable: false,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
    create: {
      userId: userMap["pending.responder@guardian.local"],
      verificationStatus: "PENDING",
      isAvailable: false,
      baseLat: -6.2002,
      baseLng: 106.8168,
      radiusKm: 5.0,
      skillsNote: "Student peer volunteer awaiting admin approval",
      appliedAt: consentAt,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
  });

  await prisma.responderProfile.upsert({
    where: { userId: userMap["responder@guardian.local"] },
    update: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      verifiedById: userMap["superadmin@guardian.local"],
      verifiedAt: new Date(),
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
    create: {
      userId: userMap["responder@guardian.local"],
      verificationStatus: "VERIFIED",
      verifiedById: userMap["superadmin@guardian.local"],
      verifiedAt: new Date(),
      isAvailable: true,
      baseLat: -6.2005,
      baseLng: 106.8170,
      radiusKm: 5.0,
      skillsNote: "Campus safety escort & peer de-escalation trained",
      appliedAt: consentAt,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
  });

  await prisma.responderProfile.upsert({
    where: { userId: userMap["responder2@guardian.local"] },
    update: {
      verificationStatus: "VERIFIED",
      isAvailable: true,
      verifiedById: userMap["superadmin@guardian.local"],
      verifiedAt: new Date(),
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
    create: {
      userId: userMap["responder2@guardian.local"],
      verificationStatus: "VERIFIED",
      verifiedById: userMap["superadmin@guardian.local"],
      verifiedAt: new Date(),
      isAvailable: true,
      baseLat: -6.2020,
      baseLng: 106.8190,
      radiusKm: 5.0,
      skillsNote: "Library wing volunteer coordinator",
      appliedAt: consentAt,
      ethicsAcceptedAt: consentAt,
      safetyProtocolAcceptedAt: consentAt,
    },
  });

  // 3. Synthetic de-identified demonstration reports for Case Management, Pattern Analyzer, & Insights
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const syntheticReports = [
    {
      trackingCode: "GRD-2026-1001",
      category: "CYBERBULLYING",
      classificationType: "REPEATED_BULLYING",
      description:
        "Synthetic demo report: Repeated mocking comments and altered screenshots shared inside an unofficial cohort chat group during late evening project sprints.",
      approxTime: "Evening 20:30 WIB (last 3 days)",
      approxLocation: "Online LMS / Cohort messaging channel",
      areaCluster: "Online Class / LMS Forum",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "IN_REVIEW",
      createdAt: new Date(now - 2 * day),
    },
    {
      trackingCode: "GRD-2026-1002",
      category: "CYBERBULLYING",
      classificationType: "REPEATED_BULLYING",
      description:
        "Synthetic demo report: Coordinated mocking screenshots and exclusionary remarks inside online cohort chat channels after group presentations.",
      approxTime: "Evening 21:15 WIB",
      approxLocation: "Cohort online discussion thread",
      areaCluster: "Online Class / LMS Forum",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "TRIAGED",
      createdAt: new Date(now - 3 * day),
    },
    {
      trackingCode: "GRD-2026-1003",
      category: "SOCIAL_EXCLUSION",
      classificationType: "REPEATED_BULLYING",
      description:
        "Synthetic demo report: Repeated removal of a student from shared lab bench bookings and group roster near the engineering lab hallway.",
      approxTime: "Afternoon 15:00 WIB",
      approxLocation: "Engineering Building Floor 3 Corridor",
      areaCluster: "Engineering & Lab Wing",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "SUBMITTED",
      createdAt: new Date(now - 4 * day),
    },
    {
      trackingCode: "GRD-2026-1004",
      category: "VERBAL",
      classificationType: "IMMEDIATE_THREAT",
      description:
        "Synthetic demo report: Loud verbal intimidation and blocking exit path near west transit gate after evening extracurricular session.",
      approxTime: "Evening 19:45 WIB",
      approxLocation: "West Bus Shelter Corridor",
      areaCluster: "Student Transit Corridor",
      isOngoing: false,
      needsImmediateHelp: false,
      caseStatus: "FOLLOW_UP_RECORDED",
      createdAt: new Date(now - 5 * day),
    },
    {
      trackingCode: "GRD-2026-1005",
      category: "PSYCHOLOGICAL",
      classificationType: "CONFLICT",
      description:
        "Synthetic demo report: Tense interpersonal disagreement over lab equipment scheduling—staff triage suggests mediation rather than repeated bullying.",
      approxTime: "Morning 10:15 WIB",
      approxLocation: "Study Commons Table B",
      areaCluster: "Library & Study Commons",
      isOngoing: false,
      needsImmediateHelp: false,
      caseStatus: "CLOSED",
      createdAt: new Date(now - 9 * day),
    },
    {
      trackingCode: "GRD-2026-1006",
      category: "SEXUAL_HARASSMENT",
      classificationType: "HARASSMENT",
      description:
        "Synthetic demo report: Unwanted repeated remarks near dormitory stairwell; routed confidentially to authorized case handler.",
      approxTime: "Evening 22:00 WIB",
      approxLocation: "North Dormitory Entrance",
      areaCluster: "Dormitory & Housing Block",
      isOngoing: true,
      needsImmediateHelp: false,
      caseStatus: "IN_REVIEW",
      createdAt: new Date(now - 10 * day),
    },
  ];

  for (const r of syntheticReports) {
    const existing = await prisma.incidentReport.findUnique({
      where: { trackingCode: r.trackingCode },
    });
    if (!existing) {
      const created = await prisma.incidentReport.create({
        data: {
          ...r,
          reporterId: userMap["user@guardian.local"],
          assignedHandlerId: userMap["handler@guardian.local"],
          institutionScope: "CAMPUS_MAIN",
          isSyntheticDemo: true,
          evidenceNote: "Synthetic sample for demonstration purposes",
          evidence: {
            create: [
              {
                filename: `screenshot-01.png`,
                storedName: `demo-${r.trackingCode}-01.png`,
                mimeType: "image/png",
                sizeBytes: 274432,
                sha256: "",
                kind: "IMAGE",
              },
              {
                filename: `screenshot-02.png`,
                storedName: `demo-${r.trackingCode}-02.png`,
                mimeType: "image/png",
                sizeBytes: 331776,
                sha256: "",
                kind: "IMAGE",
              },
              {
                filename: `chat-export.pdf`,
                storedName: `demo-${r.trackingCode}-03.pdf`,
                mimeType: "application/pdf",
                sizeBytes: 786432,
                sha256: "",
                kind: "DOCUMENT",
              },
            ],
          },
        },
      });
      await prisma.caseNote.create({
        data: {
          reportId: created.id,
          authorId: userMap["handler@guardian.local"],
          noteType: "ASSIGNMENT",
          content: "Synthetic demo record seeded for Case Handler review workflow.",
        },
      });
    }
  }

  // 4. Seed one resolved historical SOS record (with ended location sharing & nulled coordinates)
  const existingDemoSos = await prisma.sosSession.findFirst({
    where: {
      userId: userMap["user@guardian.local"],
      endedReason: "Requester confirmed safe (Seeded demo)",
    },
    select: { id: true },
  });
  if (!existingDemoSos) {
    const resolvedAt = new Date(now - 2 * day);
    const createdAt = new Date(now - 2 * day - 12 * 60 * 1000);
    const demoSos = await prisma.sosSession.create({
      data: {
        userId: userMap["user@guardian.local"],
        alertType: "HELP_ALERT",
        status: "RESOLVED",
        latitude: null,
        longitude: null,
        locationAccuracy: null,
        locationLabel: "Library Lobby (Historical Demo — Coordinates Cleared)",
        gpsFallbackMode: "GPS",
        expiresAt: new Date(createdAt.getTime() + 30 * 60 * 1000),
        locationSharingEndedAt: resolvedAt,
        endedReason: "Requester confirmed safe (Seeded demo)",
        acceptedByResponderId: userMap["responder@guardian.local"],
        dispatchedCount: 1,
        createdAt,
      },
    });
    await prisma.sosDispatch.create({
      data: {
        sosSessionId: demoSos.id,
        responderUserId: userMap["responder@guardian.local"],
        status: "REVOKED",
        approxDistanceMeters: 180,
        notifiedAt: createdAt,
        respondedAt: new Date(createdAt.getTime() + 90 * 1000),
      },
    });
  }

  // 5. Verified Safe Zone directory entries + 1 pending suggestion for admin review
  const safeZones = [
    {
      name: "Layanan SAPA 129 (KemenPPPA)",
      category: "PROTECTION_SERVICE",
      address: "Jl. Medan Merdeka Barat No. 15, Jakarta Pusat (Layanan Nasional)",
      phone: "129 / WA 08111-129-129",
      operatingHours: "24 jam setiap hari",
      sourceName: "Kementerian Pemberdayaan Perempuan dan Perlindungan Anak RI",
      sourceUrl: "https://www.kemenpppa.go.id",
      status: "VERIFIED",
      reviewNote: "Layanan resmi pemerintah untuk pelaporan kekerasan dan perundungan perempuan & anak.",
    },
    {
      name: "Call Center Kepolisian Republik Indonesia (110)",
      category: "SECURITY_POST",
      address: "Polres / Polsek terdekat di seluruh wilayah Indonesia",
      phone: "110",
      operatingHours: "24 jam setiap hari",
      sourceName: "Kepolisian Negara Republik Indonesia",
      sourceUrl: "https://polri.go.id",
      status: "VERIFIED",
      reviewNote: "Saluran resmi penanganan darurat ancaman fisik dan tindak kekerasan.",
    },
    {
      name: "Public Safety Center (PSC 119) — Layanan Medis Darurat",
      category: "HEALTHCARE",
      address: "Jaringan RSUD & Puskesmas Rujukan Nasional",
      phone: "119 / 118",
      operatingHours: "24 jam setiap hari",
      sourceName: "Kementerian Kesehatan RI",
      sourceUrl: "https://kemkes.go.id",
      status: "VERIFIED",
      reviewNote: "Layanan darurat medis dan rujukan penanganan cedera atau krisis kesehatan.",
    },
    {
      name: "UPTD PPA — Pusat Layanan Perlindungan Perempuan & Anak",
      category: "SOCIAL_SERVICE",
      address: "Kantor Dinas PPPA Provinsi / Kabupaten / Kota setempat",
      phone: "129",
      operatingHours: "Senin–Jumat, 08:00–16:00 WIB",
      sourceName: "KemenPPPA RI — Direktori Layanan PPA",
      sourceUrl: "https://www.kemenpppa.go.id",
      status: "VERIFIED",
      reviewNote: "Pendampingan psikologis, hukum, dan rujukan rumah aman tingkat daerah.",
    },
    {
      name: "Unit Konseling & Satgas Pencegahan Kekerasan Kampus Utama",
      category: "TRUSTED_FACILITY",
      address: "Gedung Layanan Mahasiswa Lt. 2, Kampus Utama (Usulan Demo)",
      phone: "021-555-0192",
      operatingHours: "Senin–Jumat, 08:30–16:30 WIB",
      sourceName: "Portal Layanan Kemahasiswaan (Demo)",
      sourceUrl: "https://example.org/campus-counseling",
      status: "PENDING",
      reviewNote: "",
    },
  ];

  for (const sz of safeZones) {
    const existingSz = await prisma.safeZoneLocation.findFirst({
      where: { name: sz.name },
      select: { id: true },
    });
    if (!existingSz) {
      await prisma.safeZoneLocation.create({
        data: {
          ...sz,
          submittedById:
            sz.status === "PENDING"
              ? userMap["user@guardian.local"]
              : userMap["superadmin@guardian.local"],
          verifiedById:
            sz.status === "VERIFIED" ? userMap["superadmin@guardian.local"] : null,
          lastVerifiedAt: sz.status === "VERIFIED" ? new Date() : null,
        },
      });
    }
  }

  // 6. Published prevention activities under Campus Main Support Circle
  const seedActivities = [
    {
      title: "Workshop Intervensi Saksi yang Aman (Bystander 101)",
      description:
        "Pelatihan praktis metode 3D (Distract, Delegate, Document) untuk membantu korban perundungan tanpa memicu eskalasi fisik.",
      format: "HYBRID",
      location: "Aula Serbaguna Kampus Utama & Zoom",
      startsAt: new Date(now + 3 * day),
      endsAt: new Date(now + 3 * day + 2 * 60 * 60 * 1000),
    },
    {
      title: "Sesi Literasi Digital & Pencegahan Cyberbullying",
      description:
        "Diskusi terbuka mengenai pengamanan akun, penyimpanan bukti tangkapan layar yang rapi, dan mekanisme pelaporan di media sosial.",
      format: "ONLINE",
      location: "Ruang Daring Komunitas GUARDIAN",
      startsAt: new Date(now + 7 * day),
      endsAt: new Date(now + 7 * day + 90 * 60 * 1000),
    },
  ];

  for (const act of seedActivities) {
    const existingAct = await prisma.preventionActivity.findFirst({
      where: { title: act.title, communityId: demoCommunity.id },
      select: { id: true },
    });
    if (!existingAct) {
      await prisma.preventionActivity.create({
        data: {
          ...act,
          status: "PUBLISHED",
          institutionScope: "CAMPUS_MAIN",
          communityId: demoCommunity.id,
          createdById: userMap["admin@guardian.local"],
        },
      });
    }
  }

  // 7. Community-contributed learning resources (2 published EN/ID + 1 pending for moderation demo)
  const seedResources = [
    {
      title: "Panduan Praktis Mendampingi Teman yang Mengalami Perundungan Digital",
      summary:
        "Langkah konkret yang aman bagi teman sebaya saat melihat pelecehan di grup obrolan atau media sosial.",
      content:
        "Dengarkan temanmu tanpa menghakimi atau menyuruhnya langsung menghapus semua pesan. Tanyakan apakah ia merasa aman hari ini dan apakah perangkatnya sedang dipantau pihak lain.\n\nBantu mendokumentasikan bukti secara rapi dengan tangkapan layar yang memuat tanggal, nama akun, serta tautan unggahan. Hindari membalas ejekan pelaku secara publik agar situasi tidak meluas.\n\nTawarkan pendampingan untuk melapor melalui Witness Mode di GUARDIAN atau menghubungi layanan resmi seperti SAPA 129 apabila ancaman mengarah pada bahaya nyata.",
      category: "witnesses",
      language: "id",
      type: "ARTICLE",
      status: "PUBLISHED",
      submittedById: userMap["admin@guardian.local"],
      verifiedById: userMap["superadmin@guardian.local"],
      verifiedAt: new Date(),
    },
    {
      title: "Preserving Digital Evidence Safely Without Escalation",
      summary:
        "A trauma-informed checklist for capturing screenshots, timestamps, and account handles before blocking.",
      content:
        "Before blocking or muting an abusive account, capture full-screen screenshots that clearly display the date, time, profile handle, and surrounding context. Avoid editing or cropping away metadata.\n\nKeep copies in a secure folder that only you can access, and never forward intimate images or harmful media to group chats. When you are ready, submit the evidence through GUARDIAN Witness Mode where files receive a receipt SHA-256 hash and restricted staff access.",
      category: "experiencing",
      language: "en",
      type: "ARTICLE",
      status: "PUBLISHED",
      submittedById: userMap["handler@guardian.local"],
      verifiedById: userMap["superadmin@guardian.local"],
      verifiedAt: new Date(),
    },
    {
      title: "Membangun Kesepakatan Ruang Aman di Grup Belajar Online",
      summary:
        "Contoh aturan sederhana agar diskusi kelompok daring tetap inklusif dan bebas ejekan berulang.",
      content:
        "Mulai proyek kelompok dengan menyepakati batas komunikasi yang jelas, termasuk larangan menyebarkan tangkapan layar percakapan pribadi di luar grup dan jam komunikasi yang wajar.\n\nJika terjadi perselisihan biasa, selesaikan secara terbuka bersama koordinator kelas. Namun bila muncul pola ejekan berulang atau pengucilan sistematis, segera dokumentasikan fakta dan arahkan ke saluran pelaporan rahasia.",
      category: "community",
      language: "id",
      type: "ARTICLE",
      status: "PENDING",
      submittedById: userMap["user@guardian.local"],
      verifiedById: null,
      verifiedAt: null,
    },
  ];

  for (const res of seedResources) {
    const existingRes = await prisma.learningResource.findFirst({
      where: { title: res.title },
      select: { id: true },
    });
    if (!existingRes) {
      await prisma.learningResource.create({ data: res });
    }
  }

  // 8. One open community proposal with 2/5 endorsements for /communities demo
  const existingProposal = await prisma.communityProposal.findFirst({
    where: { name: "Ruang Aman Pelajar & Mahasiswa Indramayu" },
    select: { id: true },
  });
  if (!existingProposal) {
    const proposal = await prisma.communityProposal.create({
      data: {
        proposerId: userMap["responder2@guardian.local"],
        name: "Ruang Aman Pelajar & Mahasiswa Indramayu",
        area: "Indramayu & Sekitarnya",
        proposal:
          "Komunitas dukungan sebaya untuk edukasi anti-perundungan, literasi keselamatan digital, dan rujukan layanan perlindungan bagi pelajar serta mahasiswa di wilayah Indramayu.",
      },
    });
    await prisma.communityProposalEndorsement.createMany({
      data: [
        { proposalId: proposal.id, userId: userMap["user@guardian.local"] },
        { proposalId: proposal.id, userId: userMap["responder@guardian.local"] },
      ],
    });
  }

  // 8b. Pre-configure demo Nearby Community Alerts & Trusted Contact for instant judge demos
  // (Keep responder@guardian.local unlinked as Trusted Contact so pre-accept responder geo-privacy demos stay accurate.)
  await prisma.user.update({
    where: { id: userMap["pending.responder@guardian.local"] },
    data: {
      nearbyAlertsEnabled: true,
      nearbyBaseLat: -6.2008,
      nearbyBaseLng: 106.8172,
      nearbyRadiusKm: 5,
    },
  });
  await prisma.user.update({
    where: { id: userMap["admin@guardian.local"] },
    data: {
      nearbyAlertsEnabled: true,
      nearbyBaseLat: -6.2004,
      nearbyBaseLng: 106.8169,
      nearbyRadiusKm: 5,
    },
  });
  await prisma.trustedContact.upsert({
    where: {
      ownerId_contactUserId: {
        ownerId: userMap["user@guardian.local"],
        contactUserId: userMap["admin@guardian.local"],
      },
    },
    update: { relationship: "LOCAL_FRIEND" },
    create: {
      ownerId: userMap["user@guardian.local"],
      contactUserId: userMap["admin@guardian.local"],
      relationship: "LOCAL_FRIEND",
    },
  });

  const existingAudit = await prisma.auditLog.count();
  if (existingAudit === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: userMap["superadmin@guardian.local"],
        action: "SEED_INITIALIZED",
        resourceType: "System",
        resourceId: "guardian-seed",
        outcome: "SUCCESS",
        metadataJson: JSON.stringify({ note: "Demo accounts and synthetic datasets seeded" }),
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
