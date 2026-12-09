import type { TranslationDict } from "./types";

export const en: TranslationDict = {
  localeName: "English",
  localeNativeName: "English",
  localeDescription: "Default interface language for GUARDIAN",

  nav: {
    brandSubtitle: "Community Protection",
    networkLabel: "Community safety network",
    emergencyLine: "Emergency 112 / 110",
    overview: "Overview",
    sosNearby: "SOS Nearby",
    sosShort: "SOS Now",
    report: "Safe Report",
    reportShort: "Report",
    support: "Support",
    learn: "Prevention",
    insights: "Insights",
    safeZone: "Safe Zone",
    recovery: "Recovery",
    community: "Community",
    settings: "Settings",
    responderConsole: "Responder Console",
    caseTriage: "Case Triage",
    adminAudit: "Admin & Audit",
    safeZoneReview: "Safe Zone Review",
    volunteerReview: "Volunteer Review",
    communityActivityReview: "Community Activities",
    roleWorkspace: "Role Workspace",
    membershipPrefix: "Membership:",
    signIn: "Sign in",
    createAccount: "Create account",
    signOut: "Sign out",
    toggleMenu: "Toggle navigation menu",
    quickActionsAria: "Mobile quick safety actions",
    primaryNavAria: "Primary navigation",
    mobileDockAria: "Quick emergency bar",
  },

  footer: {
    title: "GUARDIAN Community Protection",
    desc: "Coordinated bullying prevention, confidential incident intake, and verified nearby safety alerting built to complement—never replace—official safety teams and emergency services.",
    privacyTitle: "Privacy & Non-Overclaim Boundaries",
    privacyDesc:
      "SOS locations are strictly role-scoped and stop sharing upon resolution, cancellation, or 30-minute expiration. Incident reports are confidentially scoped and audited, never absolute anonymity guarantees. Dial 112 / 110 / SAPA 129 for immediate life safety emergencies.",
    quickModules: "Quick Modules",
  },

  common: {
    loading: "Loading...",
    loadingWorkspace: "Loading workspace...",
    refresh: "Refresh",
    cancel: "Cancel",
    close: "Close",
    save: "Save",
    saving: "Saving...",
    submit: "Submit",
    submitting: "Submitting...",
    back: "Back",
    next: "Next",
    openModule: "Open module",
    active: "Active",
    signedInRequired: "Sign in required",
    accessRestricted: "Access Restricted (HTTP 403)",
    networkError: "Network error while contacting server.",
    all: "All",
    copy: "Copy",
    copied: "Copied",
    yes: "Yes",
    no: "No",
  },

  enums: {
    roles: {
      MEMBER: "GUARDIAN Member",
      CASE_HANDLER: "Case Handler",
      INSTITUTION_ADMIN: "Community Administrator",
      SUPER_ADMIN: "Platform Super Administrator",
    },
    verification: {
      PENDING: "PENDING",
      VERIFIED: "VERIFIED",
      REJECTED: "REJECTED",
      SUSPENDED: "SUSPENDED",
    },
    sosStatus: {
      CREATED: "Created",
      DISPATCHING: "Dispatching",
      RESPONDER_NOTIFIED: "Responders Notified",
      ACCEPTED: "Accepted",
      ASSISTANCE_IN_PROGRESS: "Assisting",
      RESOLVED: "Resolved Safely",
      CANCELLED: "Cancelled",
      EXPIRED: "Expired (TTL)",
      UNANSWERED: "Unanswered",
      ESCALATED: "Escalated",
    },
    sosStatusExplain: {
      CREATED: "Alert initialized.",
      DISPATCHING: "Matching verified responders inside radius...",
      RESPONDER_NOTIFIED:
        "Verified nearby responders alerted. Waiting for someone to accept.",
      ACCEPTED:
        "A verified responder accepted and is coordinating safe assistance.",
      ASSISTANCE_IN_PROGRESS:
        "Responder is actively assisting you toward a safe public spot.",
      UNANSWERED:
        "No verified responder matched within radius or accepted yet. Move toward a staffed public lobby and dial 112 / 110.",
      ESCALATED: "Escalated for priority institutional attention.",
      RESOLVED: "Marked safe. Live location sharing has stopped.",
      CANCELLED: "Cancelled. Location sharing stopped immediately.",
      EXPIRED: "Session reached 30-minute time limit and stopped sharing.",
    },
    caseStatus: {
      SUBMITTED: "Submitted",
      TRIAGED: "Triaged",
      IN_REVIEW: "In Review",
      FOLLOW_UP_RECORDED: "Follow-up Recorded",
      REFERRED: "Referred",
      CLOSED: "Closed",
    },
    categories: {
      PHYSICAL: "Physical Bullying / Violence",
      VERBAL: "Verbal Bullying / Threats",
      PSYCHOLOGICAL: "Psychological / Emotional Bullying",
      SOCIAL_EXCLUSION: "Social Exclusion / Relational Aggression",
      CYBERBULLYING: "Cyberbullying / Online Harassment",
      SEXUAL_HARASSMENT: "Sexual Harassment",
      OTHER_SAFETY: "Other Safety Concern",
    },
    classifications: {
      CONFLICT: "Ordinary Interpersonal Conflict",
      REPEATED_BULLYING: "Repeated Bullying Pattern",
      HARASSMENT: "Harassment / Sexual Harassment",
      VIOLENCE: "Physical Violence",
      IMMEDIATE_THREAT: "Immediate Safety Threat",
      UNCLASSIFIED: "Pending Staff Triage",
    },
    areaClusters: {
      "North Campus Courtyard": "North Campus Courtyard",
      "Engineering & Lab Wing": "Engineering & Lab Wing",
      "Library & Study Commons": "Library & Study Commons",
      "Student Transit Corridor": "Student Transit Corridor",
      "Dormitory & Housing Block": "Dormitory & Housing Block",
      "Online Class / LMS Forum": "Online Class / LMS Forum",
      "General Community Area": "General Community Area",
    },
    timeBuckets: {
      "Morning (06:00–11:59)": "Morning (06:00–11:59)",
      "Afternoon (12:00–17:59)": "Afternoon (12:00–17:59)",
      "Evening / Night (18:00–23:59)": "Evening / Night (18:00–23:59)",
      "Late Night (00:00–05:59)": "Late Night (00:00–05:59)",
    },
    auditOutcomes: {
      ALL: "All",
      SUCCESS: "Success",
      DENIED: "Denied",
      RATE_LIMITED: "Rate Limited",
    },
    trendDirection: {
      INCREASE: "Increasing",
      DECREASE: "Decreasing",
      STABLE: "Stable",
      INSUFFICIENT_HISTORY: "Insufficient History",
    },
    noteTypes: {
      STATUS_CHANGE: "Status Change",
      FOLLOW_UP: "Follow-up",
      INTERNAL_NOTE: "Internal Note (Staff Only)",
      ASSIGNMENT: "Handler Assignment",
    },
  },

  home: {
    badge: "Anti-Bullying & Community Protection Platform",
    brandTagline: "You are not alone.",
    heroTitle:
      "Safety when you need it. Support when bullying repeats.",
    heroSubtitle:
      "GUARDIAN brings together nearby verified SOS alerting, trauma-informed guidance, safe incident intake, prevention learning, and audited institutional case review—built with strict privacy boundaries.",
    ctaSos: "Open SOS & Help Alert",
    ctaReport: "Submit Safe Report",
    ctaSupport: "Practical Support",
    tieringTitle: "Clear Emergency Tiering",
    sosNowTitle: "SOS NOW — Immediate Physical Danger",
    sosNowDesc:
      "Time-boxed coordinates dispatched strictly to verified responders within radius. Call 112 / 110 first for active assaults or weapons.",
    helpAlertTitle: "HELP ALERT — Urgent Safety Assistance",
    helpAlertDesc:
      "Feeling followed, intimidated, or cornered and requesting calm accompaniment to a staffed space.",
    welcomeBack: "Welcome back,",
    memberWelcomeHint:
      "You are signed in as a GUARDIAN member. Responder capability is optional and can be managed below.",
    roleWorkspaceLabel: "Your Role Workspace",
    scopeLabel: "Institution Scope:",
    goSosConsole: "SOS Console",
    goMyReports: "My Reports",
    goResponderQueue: "Responder Dispatch Queue",
    goCaseTriage: "Case Triage & Pattern Analyzer",
    goAdminLogs: "Responder Verification & Audit Logs",
    goSettings: "Language & Accessibility Settings",
    statsTitle: "Live Community Protection Snapshot",
    protocolEyebrow: "Operating protocol",
    protocolHeading: "How protection works, step by step.",
    statReports: "De-identified Reports",
    statResponders: "Verified Responders",
    statSos: "SOS Sessions Logged",
    statLiveDemo: "Synthetic Demo / Live",
    triageHeading: "Not sure where to start? Choose what fits right now",
    situations: [
      {
        title: "Immediate physical danger",
        action: "Open SOS NOW",
        href: "/sos",
        badge: "Urgent Safety",
        desc: "Alert nearby verified responders or dial 112 / 110 directly.",
        tone: "red",
      },
      {
        title: "Feeling followed or unsafe",
        action: "Request HELP ALERT",
        href: "/sos",
        badge: "Safety Escort",
        desc: "Get calm accompaniment to a lit, staffed public lobby.",
        tone: "amber",
      },
      {
        title: "Experienced ongoing bullying",
        action: "Submit Safe Report",
        href: "/report",
        badge: "Confidential",
        desc: "Document repeated incidents privately for scoped staff review.",
        tone: "teal",
      },
      {
        title: "Witness or supporter needing guidance",
        action: "View Support Center",
        href: "/support",
        badge: "Practical Guides",
        desc: "Learn low-risk bystander action and evidence preservation.",
        tone: "slate",
      },
    ],
    modelSteps: [
      {
        num: "1",
        title: "Verified & Bounded Response",
        desc: "Only admin-verified responders inside scope/radius receive alerts, with exact map pins gated until acceptance.",
      },
      {
        num: "2",
        title: "Fair Non-Judicial Triage",
        desc: "Separates ordinary conflict from repeated bullying patterns without automated guilt verdicts or public shaming.",
      },
      {
        num: "3",
        title: "Automatic Coordinate Expiration",
        desc: "Location sharing ends immediately on Resolve, Cancel, or 30-min TTL, backed by immutable audit logging.",
      },
    ],
    timelineTitle: "Recent Platform Safety Activity",
    timelineSubtitle: "Role-scoped operational safeguards running live",
    pillarsHeading: "Five Connected Protection Pillars",
    pillarsSubtitle:
      "Explore prevention tools, confidential reporting, and role-scoped response workflows.",
    pillars: [
      {
        title: "SOS Nearby",
        href: "/sos",
        badge: "Urgent Safety",
        description:
          "Two-tier emergency alerting (SOS NOW & HELP ALERT) with GPS capture, manual/offline fallbacks, and verified-only dispatch.",
      },
      {
        title: "Safe Reporting",
        href: "/report",
        badge: "Confidential",
        description:
          "Guided intake separating ordinary conflict from bullying, with validated evidence uploads stored outside public web paths.",
      },
      {
        title: "Support Center",
        href: "/support",
        badge: "Guidance",
        description:
          "Situation-based trauma-informed steps plus direct click-to-call national emergency helplines (112 / 110 / SAPA 129).",
      },
      {
        title: "Prevention Paths",
        href: "/learn",
        badge: "5 Role Paths",
        description:
          "Interactive real-life decision scenarios tailored to targets, bystanders, parents, educators, and responders.",
      },
      {
        title: "Triage & Insights",
        href: "/insights",
        badge: "Explainable",
        description:
          "Scoped case management for staff and transparent rule-based pattern grouping—never assigning individual guilt.",
      },
    ],
    privacyHeading: "Honest Privacy & Non-Overclaim Architecture",
    privacyBody:
      "GUARDIAN enforces role authorization on every API route and SSE stream, stores uploaded evidence outside public paths, verifies responders institutionally without citizen IDs, and clearly marks synthetic demo data.",
  },

  demo: {
    badge: "Interactive Evaluation & Role Switcher",
    title: "Switch Between Seeded Demo Roles in One Click",
    subtitle:
      "Every account below authenticates via real HttpOnly session cookies and enforces full backend RBAC. Demo password:",
    passwordLabel: "GuardianDemo2026!",
    flowTitle: "Recommended Judge Walkthrough",
    flowSteps:
      "Member applies -> Admin verifies capability -> Member sends SOS -> Verified responder accepts",
    signingIn: "Signing in...",
    activePill: "Active",
    loginFailed: "Demo login failed.",
    accounts: [
      {
        email: "user@guardian.local",
        label: "GUARDIAN Member",
        badge: "Requester & Reporter",
        note: "Trigger SOS NOW / HELP ALERT, report incidents, apply for responder capability",
        redirect: "/",
      },
      {
        email: "pending.responder@guardian.local",
        label: "Applicant Member",
        badge: "Pending Verification",
        note: "Applied as responder: no alerts or coordinates until an administrator verifies",
        redirect: "/responder",
      },
      {
        email: "responder@guardian.local",
        label: "Verified Responder",
        badge: "Nearby Dispatch",
        note: "Receive nearby alerts, view scoped map, accept or resolve",
        redirect: "/responder",
      },
      {
        email: "handler@guardian.local",
        label: "Case Handler",
        badge: "Triage & Patterns",
        note: "Manage scoped cases, add notes, inspect Pattern Analyzer",
        redirect: "/cases",
      },
      {
        email: "admin@guardian.local",
        label: "Institution Admin",
        badge: "Governance & Audit",
        note: "Approve/reject responders, inspect abuse reports & AuditLog",
        redirect: "/admin",
      },
      {
        email: "superadmin@guardian.local",
        label: "Super Admin",
        badge: "Global Scope",
        note: "Cross-institution governance and platform-wide audit view",
        redirect: "/admin",
      },
    ],
  },

  memberDashboard: {
    membershipLabel: "Membership",
    membershipValue: "GUARDIAN Member",
    membershipDesc:
      "Every account is an Anggota GUARDIAN with full access to SOS, confidential reporting, and support. Responder status is an optional capability you can add later.",
    responderLabel: "Responder Capability",
    notApplied: "Not applied",
    notAppliedDesc:
      "You are already a full member. If you want to help nearby members as a verified responder, apply below and accept the ethics and safety protocol.",
    applyCta: "Apply as Responder",
    pending: "Pending review",
    pendingDesc:
      "Your application is waiting for administrator review. You will not receive SOS alerts or victim coordinates until approved.",
    viewApplication: "View application",
    verified: "Verified",
    verifiedDesc:
      "You are a verified responder. While on duty, nearby SOS alerts inside your radius can reach you. You can still send your own SOS anytime.",
    available: "On duty",
    offDuty: "Off duty",
    openConsole: "Open responder console",
    dutyHint:
      "Toggle duty to control whether new nearby alerts reach you. Declining a request never penalizes you.",
    rejected: "Not approved",
    rejectedDesc:
      "Your responder application was not approved. You remain a full GUARDIAN member and can reapply.",
    rejectedReason: "Reviewer note",
    suspended: "Suspended",
    suspendedDesc:
      "Your responder capability is suspended. You remain a member; contact an administrator before reapplying.",
    reapplyCta: "Review & reapply",
    savedOn: "You are now on duty for nearby alerts.",
    savedOff: "You are now off duty. No new alerts will be sent to you.",
  },

  auth: {
    loginHeroBadge: "Scoped & Audited Access",
    loginHeroTitle: "Welcome back to GUARDIAN",
    loginHeroBody:
      "Your session is protected with server-validated HttpOnly cookies, database session revocation, and language preference persistence.",
    loginBullets: [
      "Only you and authorized handlers can view your submitted reports.",
      "Live SOS locations are never exposed to unverified responders.",
      "Support guides and official hotlines (112 / 110 / SAPA 129) remain reachable anytime.",
    ],
    loginEmergencyFoot:
      "For immediate physical emergencies, call 112 or 110 directly.",
    loginFormTitle: "Sign in with your account",
    loginFormSub: "Or choose one of the seeded role accounts below.",
    emailLabel: "Email address",
    passwordLabel: "Password",
    signInBtn: "Sign in",
    signingInBtn: "Signing in...",
    newToGuardian: "New to GUARDIAN?",
    createLink: "Create a GUARDIAN member account",
    invalidCreds: "Invalid email or password.",

    registerTitle: "Become an Anggota GUARDIAN",
    registerSub:
      "One membership for everyone. Responder capability can be added later after verification.",
    memberNoticeTitle: "One membership. Every protection tool included.",
    memberNoticeBody:
      "Everyone who joins GUARDIAN becomes an Anggota GUARDIAN. SOS, confidential reporting, and support guides are available immediately—no responder role required.",
    memberCapabilities: [
      "Send SOS NOW or HELP ALERT with a 30-minute location-sharing limit",
      "Submit confidential incident reports with private tracking",
      "Access trauma-informed support guides and prevention scenarios",
      "Optionally apply later to become a verified nearby responder",
    ],
    memberPillSos: "SOS & Help Alert",
    memberPillReport: "Confidential reports",
    memberPillSupport: "Support & prevention",
    responderCapabilityNote:
      "Responder status is optional. After registering, apply from your dashboard, accept the ethics and safety protocol, and wait for administrator verification. Unverified members never receive victim coordinates.",
    step2Details: "Account Details",
    fullNameLabel: "Full Name / Display Name",
    namePlaceholder: "Nadia Pratama",
    emailPlaceholder: "nadia@campus.edu",
    passwordMinLabel: "Password (min 8 characters)",
    baseLat: "Base Lat",
    baseLng: "Base Lng",
    radiusKm: "Radius (km)",
    createAccountBtn: "Create Account",
    creatingAccountBtn: "Creating account...",
    alreadyRegistered: "Already registered?",
    signInHere: "Sign in here",
    regFailed: "Registration failed.",
  },

  sos: {
    headerTitle: "Urgent Help & Verified Nearby Alerting",
    headerDesc:
      "GUARDIAN coordinates nearby verified peer helpers when available—it never guarantees immediate arrival. If someone is assaulting you, blocking exits, or carrying a weapon, call official emergency services first.",
    signInTitle: "Sign in required to send tracked SOS alerts",
    signInDesc:
      "Authentication prevents spoofed alerts and lets you revoke location sharing anytime. Official hotlines above remain accessible without signing in.",
    step1Label: "Step 1 · Location & Fallback",
    step1Title: "Choose how responders locate you safely",
    step1Desc:
      "Granting GPS lets GUARDIAN alert verified responders closest to you. If location permission is blocked, choose Manual Landmark or Offline Guidance—help never depends solely on GPS.",
    btnUseGps: "Use Live Browser GPS",
    btnCapturingGps: "Capturing GPS...",
    btnManualLandmark: "Deny / Manual Landmark",
    btnOfflineMode: "Offline Guidance Mode",
    btnResetDemo: "Reset Demo Campus GPS",
    landmarkLabel: "Landmark / Building / Floor Description",
    landmarkPlaceholder: "e.g., Library Ground Lobby near West Exit",
    toggleCoordsShow: "Show / edit exact coordinates (Advanced / Demo)",
    toggleCoordsHide: "Hide exact coordinates",
    latLabel: "Latitude (optional)",
    lngLabel: "Longitude (optional)",
    modeReadyGps: "GPS Ready",
    modeManual: "MANUAL_APPROX",
    modeOffline: "OFFLINE_GUIDANCE",
    privacyCheckStrong: "Pre-share privacy agreement:",
    privacyCheckBody:
      "My location/landmark is shared only with administrator-verified nearby responders while active (auto-expires after 30 minutes or immediately on Cancel / Resolve) and does not replace calling 112 / 110.",
    sseLabel: "Real-time SSE link:",
    sseConnected: "Connected (Live Updates Active)",
    sseConnecting: "Connecting...",
    sseReconnecting: "Reconnecting...",
    step2Label: "Step 2 · Select Urgency & Trigger",
    step2Title: "Choose alert severity",
    sosNowTitle: "SOS NOW",
    sosNowBadge: "IMMEDIATE DANGER",
    sosNowDesc:
      "Physical assault, cornered, weapon threat, or active violence. Dispatches up to 5 verified nearby responders immediately.",
    helpAlertTitle: "HELP ALERT",
    helpAlertBadge: "URGENT ASSISTANCE",
    helpAlertDesc:
      "Being followed, escalating verbal intimidation, or needing a safe peer escort to a staffed public space.",
    rateLimitNote:
      "Anti-spam protection: max 5 SOS triggers per 5 minutes, 1 active SOS session at a time.",
    activeStages: [
      "1. Alert Created",
      "2. Responders Alerted",
      "3. Helper Accepted",
      "4. Assisting / Safe",
    ],
    activeSosNow: "SOS NOW — Active",
    activeHelpAlert: "HELP ALERT — Active",
    statusPrefix: "Status:",
    modePrefix: "Mode:",
    locationPrefix: "Location:",
    notProvided: "Not provided",
    dispatchedTo: "Dispatched to",
    verifiedRespondersWord: "verified responder(s)",
    acceptedBanner:
      "Accepted by Verified Responder: {name} — stay near a staffed or lit public space.",
    unansweredBanner:
      "No verified responder matched within radius for your submitted location. Move to a staffed lobby or security post, call 112 / 110, or tap Escalate.",
    btnResolve: "Mark Resolved (Stop Sharing)",
    btnEscalate: "Escalate",
    btnCancel: "Cancel Alert",
    btnAbuse: "Report Abuse",
    abuseFormTitle: "Report Responder Misconduct or Safety Abuse",
    abusePlaceholder: "Describe what happened...",
    abuseSubmit: "Submit Abuse Report",
    historyTitle: "Your Recent SOS History",
    historyEmpty:
      "No SOS alerts sent under this account yet. Past alerts appear here with final status and coordinate-revocation timestamps.",
    sharingActive: "Active",
    sharingEnded: "Ended (Redacted)",
    responderPrefix: "Responder:",
    errDisclosure:
      "Please acknowledge the pre-share privacy disclosure before sending an alert.",
    errGpsTimeout:
      "Browser GPS timed out or is waiting on permission. Enter a manual landmark below, click Reset Demo Campus GPS, or call 112/110.",
    errGpsDenied:
      "GPS permission was denied or unavailable. Switched to Manual Approximate Landmark mode.",
    errGpsUnavailable:
      "Browser geolocation is unavailable. Switched to Manual Approximate Location mode.",
    errAbuseLength:
      "Please describe the abuse or safety concern (at least 5 characters).",
    msgGpsCaptured:
      "Live GPS captured ({lat}, {lng}, ±{acc}m). Note: responders match strictly inside radius of these coordinates.",
    msgDemoRestored: "Demo campus coordinates restored (-6.2, 106.8167).",
    msgDispatched:
      "{type} dispatched to {count} verified nearby responder(s).",
    msgEnded:
      "Session safely marked {status} at {time}. Live location sharing stopped immediately and coordinates are revoked from responders.",
    msgUpdated: "Session updated to {status}.",
    msgAbuseLogged:
      "Safety/abuse concern logged for Institution Admin review.",
    errNetFallback:
      "Network failure reaching GUARDIAN server. Use the 112 / 110 emergency helplines immediately.",
  },

  responder: {
    protectedTitle: "Responder Console Protected",
    protectedDesc:
      "Sign in with your GUARDIAN member account to apply for responder capability or manage your duty status.",
    title: "Community Responder Workspace",
    subtitle:
      "Verified peer safety coordination based on your location and coverage radius.",
    notAppliedBadge: "Responder capability not active",
    applyTitle: "Apply for responder capability",
    applyDesc:
      "Responder status is optional. Accept the ethics and safety protocol to submit an application. An administrator reviews every application before any nearby alert is sent to you.",
    ethicsLabel:
      "I commit to consent-first, non-confrontational peer support and will never pursue, detain, or publicly expose anyone.",
    safetyLabel:
      "I will follow the safety protocol: move toward lit public spaces, coordinate with official security, and call 112 / 110 for weapons or active violence.",
    applyBtn: "Submit responder application",
    applyingBtn: "Submitting application...",
    msgApplied:
      "Application submitted. You will not receive alerts or coordinates until an administrator verifies you.",
    errConsentRequired:
      "Please accept both the ethics and safety protocol before applying.",
    pendingTitle: "Application pending administrator review",
    pendingDesc:
      "Your ethics and safety acknowledgements were recorded. You will not receive SOS alerts or victim coordinates until verification completes.",
    rejectedTitle: "Responder application not approved",
    rejectedDesc:
      "An administrator did not approve your application. You remain a full GUARDIAN member and may reapply.",
    suspendedTitle: "Responder capability suspended",
    reapplyDesc:
      "You can review the protocol and submit a new application below.",
    reapplyBtn: "Reapply for responder capability",
    dutyAvailable: "Duty: Available",
    dutyOff: "Duty: Off-Duty",
    streamLive: "Live Stream Active",
    streamReconnecting: "Stream Reconnecting",
    verifPrefix: "Verification:",
    safetyRules: [
      {
        title: "1. Do Not Confront:",
        body: "Never pursue or physically detain alleged aggressors.",
      },
      {
        title: "2. Lit Public Spaces:",
        body: "Guide callers toward staffed lobbies or security desks.",
      },
      {
        title: "3. Escalate Threats:",
        body: "Call 112 / 110 immediately if weapons or assault are present.",
      },
    ],
    restrictedTitle: "Responder Capability Required (HTTP 403)",
    adminNotePrefix: "Admin Note:",
    settingsTitle: "Availability & Coverage Zone",
    availableToggleLabel: "Available to receive SOS",
    skillsNoteLabel: "Training / Shift Note",
    savePrefsBtn: "Save Preferences",
    queueTitle: "Geo-Matched Nearby Alerts",
    emptyTitle: "No active alerts in your queue",
    emptyVerifiedDesc:
      "When a nearby community member sends an SOS NOW or HELP ALERT within your coverage radius, it streams here automatically.",
    emptyPendingDesc:
      "Once an administrator verifies your responder capability, alerts within your radius will stream here.",
    callerPrefix: "Caller:",
    landmarkPrefix: "Landmark:",
    gpsOnly: "GPS Only",
    modePrefix: "Mode:",
    sessionPrefix: "Session:",
    dispatchPrefix: "Dispatch:",
    preAcceptPrivacy:
      "Privacy guard: exact map coordinates and caller name unlock only after you accept this dispatch.",
    btnAccept: "Accept & View Location",
    btnDecline: "Decline",
    btnUnable: "Unable",
    btnStartAssisting: "Mark Assisting",
    btnMarkSafe: "Mark Safe / Resolved",
    btnAbuse: "Abuse",
    abuseTitle: "Report False / Abusive SOS Alert",
    abusePlaceholder:
      "Describe why this alert appears abusive or false...",
    abuseSubmit: "Submit Abuse Report",
    msgSavedOnDuty: "Responder dispatch preferences saved (On Duty).",
    msgSavedOffDuty:
      "Responder dispatch preferences saved (Paused / Off-Duty).",
    msgResponded: "Response recorded: {decision}.",
    msgTransitioned: "SOS marked as {status}.",
    msgAbuseSaved: "Abuse report recorded for Admin review.",
    errAbuseMin:
      "Please describe the abuse concern (at least 5 characters).",
  },

  report: {
    signInTitle: "Confidential Reporting Requires Sign-In",
    signInDesc:
      "Signing in lets you choose identity-minimized confidentiality, receive follow-up tracking codes, and keep your reports completely isolated from other regular users.",
    badge: "Structured Safe Incident Reporting",
    title: "Report bullying, harassment, or safety concerns",
    subtitleBeforeLink: "Facing immediate physical danger right now? Use ",
    subtitleLink: "SOS Nearby",
    subtitleAfterLink:
      " or call 112 / 110 instead of waiting for case review.",
    conflictTitle: "Ordinary Interpersonal Conflict",
    conflictDesc:
      "Mutual disagreement on roughly equal footing without repeated targeted humiliation, coercion, or threats.",
    bullyingTitle: "Repeated Bullying / Harassment",
    bullyingDesc:
      "Repeated harmful actions, intimidation, social sabotage, or power imbalance—or a single severe threat or sexual harassment incident.",
    formTitle: "New Incident Report",
    stepPills: [
      "01 Context",
      "02 Evidence",
      "03 Confidentiality",
      "04 Review & Submit",
    ],
    sec1Title: "01 · Incident Context",
    categoryLabel: "Incident Category",
    classificationLabel: "Situation Classification",
    descLabel: "What happened? (Factual description, min 15 chars)",
    descPlaceholder:
      "Describe key events, dates, frequency, and any witnesses...",
    ongoingLabel: "Pattern is ongoing / repeated",
    urgentLabel: "Needs urgent handler outreach",
    sec2Title: "02 · Time, Location & Optional Evidence",
    areaClusterLabel: "Area Cluster",
    approxTimeLabel: "Approximate Time",
    approxTimePlaceholder: "Tuesday around 17:30",
    locationLabel: "Location / Channel",
    locationPlaceholder: "Building C East Hallway",
    evidenceFileLabel: "Evidence Upload (PNG/JPEG/WEBP/PDF, max 2 MB)",
    chooseFile: "Choose evidence file...",
    evidenceNoteLabel: "Evidence Context Note",
    evidenceNotePlaceholder: "e.g., Screenshot from lab group chat",
    sec3Title: "03 · Confidentiality & Privacy Disclosure",
    confIdentifiedTitle: "Open (identity visible to authorized case staff)",
    confIdentifiedDesc:
      "Authorized staff can contact you directly for follow-up.",
    confMinimalTitle: "Confidential (identity minimized in the case queue)",
    confMinimalDesc:
      "Hides your name/email from Case Queue UI while retaining account ownership for tracking.",
    anonymousTitle: "Anonymous",
    anonymousDesc:
      "No account identity is attached. Network metadata may still be processed for abuse prevention. You cannot receive follow-up or see this report in My Reports; save the reference shown after submission.",
    anonymousNoFollowUp:
      "This anonymous report is not linked to an account. GUARDIAN cannot provide private status updates or recover it if you lose the reference.",
    guestReportNotice:
      "You can submit an anonymous report without signing in. Anonymous reports cannot receive private follow-up; sign in to choose an identified option.",
    successAnonymous:
      "This report is not linked to your account. Save the reference; it cannot be used to sign in or retrieve report contents.",
    disclosureStrong: "Confidentiality Disclosure:",
    disclosureBody:
      "Only scoped Case Handlers and Administrators inside your institution can review this report. GUARDIAN cannot guarantee absolute anonymity if legal reporting or life-safety escalation is required.",
    reviewTitle: "Review Before Submitting",
    reviewSub:
      "Double-check category, time/location, confidentiality mode, and evidence before sending.",
    reviewEditBtn: "Edit Details",
    reviewBtn: "Review Report",
    submitBtn: "Submit Confidential Report",
    successPrefix: "Report submitted safely. Tracking reference:",
    myReportsTitle: "My Submitted Reports",
    privateBadge: "Strictly private to you",
    emptyReportsTitle: "No reports submitted yet",
    emptyReportsDesc:
      "Submitted reports show tracking IDs, status updates, and non-internal staff follow-up notes here.",
    downloadEvidence: "Download Evidence",
    followUpTitle: "Follow-Up Updates",
  },

  support: {
    badge: "Practical Support & De-Escalation Center",
    title:
      "Calm, situation-specific guidance when you need clear next steps",
    subtitle:
      "Practical steps for targets, bystanders, and supporters—helping you stay physically safe and preserve factual records cleanly.",
    ctaSos: "Immediate SOS",
    ctaReport: "File Safe Report",
    scopeTitle: "Important Scope Notice:",
    scopeBody:
      "GUARDIAN guidance provides practical safety structure and does not replace licensed medical, psychological, legal, or official police emergency intervention. If anyone is in immediate danger, contact emergency services directly.",
    filterAll: "All Situations",
    filterImmediate: "Immediate Threat & Escalation",
    filterGuidance: "Ongoing, Cyber & Witness",
    filterPrep: "Evidence Preparation",
    hotlinesTitle: "Official Emergency & Support Helplines (Tap to Call)",
    doThis: "Do This Safely",
    avoidThis: "What to Avoid",
    urgencyLabels: {
      IMMEDIATE: "IMMEDIATE",
      GUIDANCE: "GUIDANCE",
      PREP: "PREPARATION",
    },
    contacts: [
      {
        label: "National Emergency Hotline",
        number: "112",
        note: "Immediate physical danger or life-threatening emergency",
      },
      {
        label: "Police Emergency",
        number: "110",
        note: "Active assault, stalking, or violent threat",
      },
      {
        label: "SAPA 129 (KemenPPPA)",
        number: "129 / WA 08111-129-129",
        note: "Violence & bullying support for women and youth",
      },
      {
        label: "Ambulance / Medical",
        number: "118 / 119",
        note: "Physical injury requiring medical attention",
      },
    ],
    guides: [
      {
        id: "physical",
        title: "When Experiencing Physical Bullying or Threat",
        subtitle:
          "Prioritize immediate bodily safety over confrontation or evidence gathering.",
        urgency: "IMMEDIATE",
        steps: [
          "Move immediately toward a lit, populated space—such as a security post, main lobby, campus office, or busy storefront.",
          "Use GUARDIAN SOS NOW if verified community responders or campus safety escorts are reachable nearby.",
          "Call local emergency services (112 / 110) or campus security directly if someone is blocking your exit or injuring you.",
          "Seek medical attention first if injured, and ask clinic staff to document injuries factually.",
        ],
        avoid: [
          "Do not attempt to fight back unless strictly defending yourself to escape.",
          "Do not stay isolated to argue or wait for an apology while unsafe.",
        ],
      },
      {
        id: "verbal-psych",
        title: "Facing Verbal, Psychological, or Exclusion Bullying",
        subtitle:
          "Repeated insults, humiliation, or social exclusion wear down confidence—document patterns safely.",
        urgency: "GUIDANCE",
        steps: [
          "Disengage calmly when safe; short neutral responses avoid feeding escalation.",
          "Keep a private dated log noting what happened, who witnessed it, and how it affected your study or safety.",
          "Reach out to a trusted advisor, counselor, faculty mentor, or family member early rather than carrying it alone.",
          "Submit a confidential GUARDIAN incident report when you want authorized staff to review repeated patterns.",
        ],
        avoid: [
          "Do not blame yourself for someone else's repeated intimidation or exclusion.",
          "Do not post retaliatory public accusations online that could escalate harm or legal risk.",
        ],
      },
      {
        id: "cyber",
        title: "Experiencing Cyberbullying or Online Harassment",
        subtitle:
          "Contain digital exposure quickly while preserving factual records.",
        urgency: "GUIDANCE",
        steps: [
          "Capture full screenshots showing usernames, dates, and context before blocking or muting accounts.",
          "Tighten privacy controls on messaging apps, social feeds, and shared class/project folders.",
          "Enable two-factor authentication if anyone attempts account harassment or impersonation.",
          "Report severe threats, non-consensual sharing, or stalking to platform moderators, institutional handlers, and SAPA 129 / police.",
        ],
        avoid: [
          "Do not reply repeatedly to provocative messages or share personal home details publicly.",
          "Do not store sensitive screenshots on shared public computers without logging out.",
        ],
      },
      {
        id: "bystander",
        title: "How Witnesses Can Help Safely",
        subtitle:
          "Active, low-risk intervention disrupts bullying without putting witnesses in harm's way.",
        urgency: "GUIDANCE",
        steps: [
          "Distract safely: interrupt the situation with an everyday question or invite the targeted person to walk away with you.",
          "Check in privately afterward: let them know what happened was not okay and offer to accompany them to help.",
          "Notify security staff, educators, or institutional administrators when a group setting becomes hostile.",
        ],
        avoid: [
          "Never record and repost humiliation videos online—sharing amplifies harm.",
          "Never physically attack or chase alleged aggressors.",
        ],
      },
      {
        id: "evidence",
        title: "Preserving Evidence Carefully",
        subtitle:
          "Factual, chronological notes help authorized responders and staff review incidents fairly.",
        urgency: "PREP",
        steps: [
          "Record dates, approximate times, locations, direct quotes, and potential witnesses while memory is fresh.",
          "Keep original digital files (screenshots, emails, chat exports) unedited when possible.",
          "Avoid adding unrelated third-party phone numbers or private bystanders' details unless directly relevant.",
        ],
        avoid: [
          "Do not secretly record in restricted spaces if unsafe or unlawful; prioritize personal safety.",
        ],
      },
      {
        id: "trusted-emergency",
        title: "Trusted People & Emergency Escalation",
        subtitle:
          "Know when institutional support stops and official emergency intervention begins.",
        urgency: "IMMEDIATE",
        steps: [
          "Contact a trusted parent, guardian, advisor, or peer supporter as soon as you feel pressured or unsafe.",
          "Contact emergency authorities (112 / 110 / 118 / SAPA 129) immediately whenever there is a weapon, physical assault, abduction risk, or credible threat of violence.",
          "Use GUARDIAN confidential reporting for structured institutional follow-up, never as a substitute for emergency dispatch.",
        ],
        avoid: [
          "Do not wait for an online report status update if someone faces imminent danger right now.",
        ],
      },
    ],
  },

  learn: {
    badge: "Prevention & Scenario Education (5 Role Paths)",
    title: "Practice safe intervention & calm boundary setting",
    subtitle:
      "Short decision scenarios tailored by community role so everyone knows how to prevent harm safely.",
    completedLabel: "Completed",
    guestNotice:
      "Feedback shown locally. Sign in to save scenario progress permanently to your profile.",
    savedNotice: "Scenario completion saved to your learning record.",
    signInLink: "Sign in",
    answeredBadge: "Answered",
    recommendedPrefix: "Recommended Practice:",
    alternativePrefix: "Safer Alternative Note:",
    pathCompletedSuffix: "completed",
    paths: [
      {
        slug: "experiencing",
        title: "Navigating Safety & Support",
        audience: "People Experiencing Bullying",
        summary:
          "Distinguish isolated friction from repeated patterns, protect privacy, and escalate safely.",
        scenarios: [
          {
            id: "exp-1",
            title: "Repeated Exclusion & Mockery in Study Group",
            situation:
              "Over three consecutive weeks, two senior peers mock your appearance in group chats and quietly remove your work from shared slides before submission.",
            options: [
              {
                id: "a",
                label:
                  "Save dated screenshots privately, distinguish this repeated pattern from a one-off disagreement, and consult a trusted advisor or submit a confidential report.",
                isRecommended: true,
                feedback:
                  "Strong choice. Repeated intimidation combined with power imbalance fits bullying criteria—preserving dated context and seeking confidential support protects your standing without public confrontation.",
              },
              {
                id: "b",
                label:
                  "Post screenshots publicly naming the individuals on campus social media.",
                isRecommended: false,
                feedback:
                  "Publicly naming accused individuals before fact-finding escalates retaliation risk and potential legal exposure without guaranteeing resolution.",
              },
            ],
          },
          {
            id: "exp-2",
            title: "Feeling Cornered After Evening Lab",
            situation:
              "Two individuals who threatened you earlier are waiting near the quiet parking path after lab hours.",
            options: [
              {
                id: "a",
                label:
                  "Stay inside the staffed building lobby, trigger GUARDIAN HELP ALERT / SOS NOW if needed, and contact campus security or 110/112.",
                isRecommended: true,
                feedback:
                  "Correct. Immediate safety comes first: remain in a visible, staffed space and contact official security alongside community assistance.",
              },
              {
                id: "b",
                label:
                  "Walk alone to the dark parking lot to prove you are not intimidated.",
                isRecommended: false,
                feedback:
                  "Walking into an isolated confrontation increases physical safety risk. Moving to a staffed public space protects you.",
              },
            ],
          },
        ],
      },
      {
        slug: "witnesses",
        title: "Safe Bystander Action",
        audience: "Witnesses & Peers",
        summary:
          "Use low-risk de-escalation (Distract, Check-In, Document, Escalate) without escalating violence.",
        scenarios: [
          {
            id: "wit-1",
            title: "Hallway Intimidation Witnessed Between Classes",
            situation:
              "You notice a student pinned verbally against lockers by three peers while passersby look away.",
            options: [
              {
                id: "a",
                label:
                  "Approach calmly with a neutral distraction ('Excuse me, Prof asked for you in room 204'), escort them away safely, and alert nearby staff.",
                isRecommended: true,
                feedback:
                  "Effective de-escalation! Creating an exit without shouting or physically confronting the group breaks the intimidation safely.",
              },
              {
                id: "b",
                label:
                  "Start shouting threats at the group or film it for social media.",
                isRecommended: false,
                feedback:
                  "Shouting escalates physical risk and filming for social media spreads harm to the targeted student.",
              },
            ],
          },
        ],
      },
      {
        slug: "parents",
        title: "Supporting With Trust & Calm",
        audience: "Parents & Supporters",
        summary:
          "Spot early warning signs and partner constructively without shaming or rash escalation.",
        scenarios: [
          {
            id: "par-1",
            title: "Sudden Withdrawal & Fear of Attending Class",
            situation:
              "A student suddenly avoids group activities, sleeps poorly, and refuses to open messaging apps without explaining why.",
            options: [
              {
                id: "a",
                label:
                  "Listen calmly without blame ('I am on your side—take your time'), check safety first, and plan together before contacting counselors/staff.",
                isRecommended: true,
                feedback:
                  "Supportive listening lowers shame so young people share critical safety context rather than hiding incidents.",
              },
              {
                id: "b",
                label:
                  "Confiscate their phone immediately and tell them to 'toughen up'.",
                isRecommended: false,
                feedback:
                  "Removing communication channels or dismissing distress often causes targets to hide escalating bullying out of fear of punishment.",
              },
            ],
          },
        ],
      },
      {
        slug: "educators",
        title: "Fair Triage & Non-Judicial Process",
        audience: "Educators & Institutional Staff",
        summary:
          "Separate interpersonal conflict from repeated bullying, uphold confidentiality, and protect fairness for all parties.",
        scenarios: [
          {
            id: "edu-1",
            title: "Received Report Naming a Student Leader",
            situation:
              "A confidential report alleges repeated psychological intimidation by a well-known student organizer.",
            options: [
              {
                id: "a",
                label:
                  "Record intake neutrally without assuming guilt, assign a scoped Case Handler, assess immediate safety/accommodations, and log every action.",
                isRecommended: true,
                feedback:
                  "Fair process protects both the reporter's safety and the respondent's right to objective review before conclusions are drawn.",
              },
              {
                id: "b",
                label:
                  "Announce the accusation publicly to the cohort to warn others immediately.",
                isRecommended: false,
                feedback:
                  "Public disclosure of unverified allegations violates confidentiality, risks defamation, and undermines fair institutional review.",
              },
            ],
          },
        ],
      },
      {
        slug: "community",
        title: "Digital Citizenship & Verified Response",
        audience: "General Community Members",
        summary:
          "Keep online spaces civil and understand responder safety boundaries.",
        scenarios: [
          {
            id: "com-1",
            title: "Receiving a Nearby HELP ALERT as a Verified Responder",
            situation:
              "You receive a verified HELP ALERT 400m away near a library exit while a user feels followed.",
            options: [
              {
                id: "a",
                label:
                  "Accept only if safe, alert campus/building security to meet at the public lobby, and help the user reach a safe public space without confronting anyone.",
                isRecommended: true,
                feedback:
                  "Exact adherence to GUARDIAN responder protocol: never pursue or confront; coordinate safe escort and official security.",
              },
              {
                id: "b",
                label:
                  "Run toward the area planning to physically detain whoever looks suspicious.",
                isRecommended: false,
                feedback:
                  "Vigilante confrontation violates safety rules, risks misidentification, and endangers both you and the caller.",
              },
            ],
          },
        ],
      },
    ],
  },

  cases: {
    protectedTitle: "Staff Case Management Protected",
    protectedDesc:
      "Sign in as a Case Handler, Institution Admin, or Super Admin.",
    title: "Scoped Case Management & Pattern Triage",
    subtitle:
      "Review confidential submissions inside your authorized scope, distinguish interpersonal conflict from repeated bullying, and log every follow-up.",
    urgentFlags: "Urgent Flags",
    newIntake: "New Intake",
    allStatuses: "All Statuses",
    noMatch: "No cases match the selected status filter.",
    syntheticBadge: "Synthetic Demo",
    urgentBadge: "URGENT",
    reporterPrefix: "Reporter:",
    anonymousReporter: "Anonymous reporter",
    handlerPrefix: "Handler:",
    unassigned: "Unassigned",
    downloadEvidence: "Download Evidence",
    updateFormTitle: "Update Case & Record Audited Note",
    statusLabel: "Status",
    classificationLabel: "Classification",
    assignLabel: "Assign Handler",
    noteVisibilityLabel: "Note Visibility",
    noteContentLabel: "Action Note (required, min 3 chars)",
    notePlaceholder:
      "Scheduled confidential intake meeting and safety accompaniment...",
    saveUpdateBtn: "Save Case Update",
    historyTitle: "Case History",
    selectCasePrompt: "Select a case from the queue to inspect or update.",
    updatedFeedbackPrefix: "Updated case & logged audit entry:",
    analyzerTitle: "Transparent Bullying Pattern Analyzer",
    analyzerCasesSuffix: "Scoped Cases",
    trendPrefix: "7-day trend:",
    recurringCategories: "Recurring Categories",
    areaClusters: "Area Clusters",
    similarityClusters: "Explainable Similarity Clusters",
    noClusters: "No multi-report keyword clusters detected yet.",
    reportsUnit: "reports",
    keywordsPrefix: "Keywords:",
    analyzerDisclaimer:
      "Rule-based analysis of reported submissions only. Patterns highlight potential recurring environments or categories for preventive review—they do not prove wrongdoing, assign guilt, diagnose individuals, or rank alleged perpetrators.",
  },

  admin: {
    protectedTitle: "Admin Console Protected",
    protectedDesc:
      "Sign in with Institution Admin or Super Admin credentials.",
    title: "Institution Governance, Responder Verification & Audit Trail",
    subtitle:
      "Simulated institutional verification approves responder readiness without collecting citizen ID numbers, KTP, or passports. Every permission check and status change is audited below.",
    kpiPending: "Pending Verification",
    kpiVerified: "Verified Responders",
    kpiAbuse: "SOS Abuse Reports",
    kpiAudit: "Recorded Audit Events",
    queueTitle: "Community Responder Verification Queue",
    queueEmpty:
      "No responder applications are waiting right now. New applications will appear here for institutional review.",
    rolePrefix: "Role:",
    scopePrefix: "Scope:",
    radiusPrefix: "Radius:",
    notePrefix: "Note:",
    reasonPrefix: "Reason:",
    btnApprove: "Approve",
    btnReject: "Reject",
    btnSuspend: "Suspend",
    reasonPlaceholderPrefix: "Reason for",
    btnConfirm: "Confirm",
    abuseTitle: "SOS Safety / Abuse Reports",
    targetPrefix: "Target:",
    reporterPrefix: "Reporter:",
    auditTitle: "Security & Access Audit Log",
    auditEmpty:
      "No audit events match this filter yet. Access checks and responder decisions will be recorded here.",
    thTime: "Time",
    thActor: "Actor",
    thAction: "Action",
    thResource: "Resource",
    thOutcome: "Outcome",
    systemActor: "System",
    updatedFeedback: "Responder updated and audit log recorded.",
  },

  insights: {
    badge: "De-Identified Community Insights",
    title: "Aggregated Community Safety Trends",
    subtitle:
      "Strictly aggregated counts by category, general area cluster, and time bucket—no identities, case descriptions, or GPS coordinates.",
    disclosureTitle: "Demonstration Data Disclosure:",
    disclosureBody:
      "Trend charts use live submissions only; clearly tagged synthetic demonstration records are excluded. Submissions are not independently verified and do not establish incident prevalence.",
    currentlyShowing: "Currently displaying",
    syntheticWord: "synthetic demo records",
    andWord: "and",
    liveWord: "live submitted reports.",
    kpiTotal: "Total De-Identified Reports",
    kpiSyntheticLive: "Synthetic Demo / Live",
    kpiResponders: "Verified Community Responders",
    kpiSos: "SOS Sessions Logged",
    filterCategoryLabel: "Highlight Category",
    allCategories: "All Categories",
    chartCategories: "Reports by Category",
    chartTime: "Time-of-Day Distribution",
    chartAreas: "Recurring Area Clusters",
    chartCaseStatus: "Case Review Status",
    reportsUnit: "reports",
    restricted: "Restricted",
    publicThresholdNotice:
      "Detailed totals and trend signals are available only to authorized staff. Public charts suppress groups smaller than five.",
    trendTitle: "Early-warning review signal",
    thresholdLabel: "Flag an increase at or above",
    trendFlag:
      "Reported volume increased beyond this review threshold. This is a prompt for human review, not a prediction or a finding of wrongdoing.",
    noTrendFlag:
      "No increase meets this threshold with enough reports in both periods. This does not mean incidents are absent.",
    dataQualityTitle: "Data quality and limitations",
    dataQualityBody:
      "Counts include submitted reports and are not independently verified. Duplicate reports have not been assessed; synthetic demonstration records are identified separately. Trends describe reports, not the prevalence of incidents.",
  },

  settings: {
    badge: "Preferences & Accessibility",
    title: "Platform Settings",
    subtitle:
      "Manage your preferred language, motion accessibility, real-time alert cues, and active session.",
    langSectionTitle: "Language / Bahasa",
    langSectionDesc:
      "Choose your interface language across all GUARDIAN pages, SOS flows, reporting forms, and safety guides. Preferences sync to your database profile when signed in.",
    currentLangLabel: "Currently active:",
    enLabel: "English",
    enDesc: "Complete English interface and safety terminology.",
    idLabel: "Bahasa Indonesia",
    idDesc: "Antarmuka lengkap Bahasa Indonesia yang jelas dan responsif.",
    previewBannerTitle: "Live Preview Active",
    previewBannerBody:
      "All navigation links, SOS buttons, and safety notices switched immediately.",
    savedGuest: "Language preference saved locally in this browser.",
    savedDb: "Preference saved to your user profile in the database.",
    saveError: "Could not save preference to server.",
    a11ySectionTitle: "Motion & Accessibility",
    a11ySectionDesc:
      "GUARDIAN automatically respects OS prefers-reduced-motion. You can also enforce reduced motion across all transitions here.",
    reducedMotionLabel: "Reduce Interface Motion",
    reducedMotionDesc:
      "Disables non-essential page entrance, stagger, and hover transitions while keeping instant emergency actions intact.",
    notifSectionTitle: "Alert Cues (Connected to Live SSE)",
    notifSectionDesc:
      "Control how GUARDIAN notifies you when active SOS updates arrive in open Responder or SOS sessions.",
    soundAlertsLabel: "Subtle Web Audio Alert Chime",
    soundAlertsDesc:
      "Plays a soft tone when a verified responder accepts your SOS or a new nearby alert arrives.",
    browserNotifLabel: "Browser Desktop Notifications",
    browserNotifDesc:
      "Shows an OS/browser notification banner for active SOS stream events when permission is granted.",
    browserNotifStatusLabel: "Browser Permission:",
    notifStatusUnsupported: "Not supported in this browser",
    notifStatusGranted: "Granted",
    notifStatusDenied: "Blocked by browser settings",
    notifStatusDefault: "Not yet requested",
    btnTestSound: "Test Chime",
    btnRequestNotifPerm: "Enable Browser Permission",
    soundPlayedToast: "Test alert chime played via Web Audio.",
    accountSectionTitle: "Account & Active Session",
    guestAccountDesc:
      "You are browsing as a guest. Preferences are persisted locally and transfer automatically if you register or sign in.",
    signedInAs: "Signed in as",
    emailLabel: "Email",
    roleLabel: "Role",
    scopeLabel: "Institution Scope",
    responderCapabilityLabel: "Responder Capability",
    responderCapabilityNotApplied: "Not applied (member only)",
    btnSignOut: "Sign out of this session",
    btnGoLogin: "Sign in or Switch Demo Role",
    profileNameLabel: "Display name",
    profileSave: "Save profile",
    profileSaved: "Profile updated.",
    profileError: "Could not update your profile.",
  },
};
