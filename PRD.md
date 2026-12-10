# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# GUARDIAN — Community Protection & Anti-Bullying Platform

**Product Name:** GUARDIAN  
**Tagline:** You Are Not Alone.  
**Product Category:** Community Protection, Anti-Bullying & Emergency Assistance Platform  
**Document Type:** Product Requirements Document  
**Version:** 1.4
**Status:** Product Definition (Revised after review)  
**Target Platform:** Responsive Web Application  
**Primary Language:** Bahasa Indonesia and English  
**Target Users:** General Community, Victims, Witnesses, Families, Volunteers, Verified Responders, and Authorized Staff

---

## Revision History

| Version | Date       | Summary of Changes |
| ------- | ---------- | ------------------ |
| 1.0     | -          | Initial product definition. |
| 1.1     | 2026-12-08 | Added measurable targets (13.1); operations, coverage, triage and service levels (5.9); legal baseline, data retention, mandatory escalation, responder liability and threat model (7.7-7.11); responder verification procedure (COMM-003); requirement IDs for all eight features; production readiness and notification delivery strategy (10.5-10.6); anonymous follow-up and responder onboarding journeys (9.6-9.7); user stories and traceability (Appendices A-B). Clarified situational personas vs. system roles, native app scope, and separated product acceptance from engineering release gates (Section 15). |
| 1.2     | 2026-12-08 | Added Quick Exit and discreet-use controls (6.6); evidence integrity and chain of custody (WITNESS-012); alternative reporting channels via WhatsApp and SMS (WITNESS-013); take-down assistance (RECOV-008); moderated peer support (3.10, COMM-009, COMM-010, ACAD-008); annual public transparency report (WARN-010); matching updates to threat model, retention, risks, metrics, priorities, roadmap, user stories, and traceability. |
| 1.3     | 2026-12-10 | Reframed GUARDIAN Academy as an article and video library; added moderated community submissions, safe YouTube embeds, and separately administrator-verified education expert capability. |
| 1.4     | 2026-12-10 | Replaced institution-admin access with Community Leader; added supported community proposals, distinct Super Admin decisions for community creation and leader appointment, and community-scoped membership/activity management. |

---

# 1. EXECUTIVE SUMMARY

## 1.1 Product Overview

GUARDIAN is a community-wide anti-bullying and community protection platform designed to prevent bullying, facilitate incident reporting, coordinate emergency assistance, support victims, and encourage collective responsibility for community safety.

GUARDIAN is built on the principle that everyone deserves to feel safe and that protecting people should not be the responsibility of victims alone.

Unlike conventional reporting applications that primarily focus on submitting complaints, GUARDIAN integrates prevention, protection, response coordination, case transparency, and recovery into a unified ecosystem.

The platform enables community members to report incidents, request emergency assistance, help people experiencing danger, access verified support locations, participate in educational programs, and contribute to a safer environment.

**Core philosophy:**

"You are not alone. Help is within reach."

## 1.2 Problem Statement

Bullying and harmful interpersonal behavior remain difficult to address because of several interconnected problems:

1. Victims may be afraid to report incidents due to intimidation, retaliation, shame, or uncertainty.
2. Witnesses and people who know about incidents may not have a safe and structured reporting channel.
3. Emergency assistance may be difficult to coordinate between people nearby and trusted responders.
4. Community members often lack clear guidance on how to help without creating additional danger.
5. Incident reporting systems may provide insufficient visibility into case progress.
6. Victims may lack access to appropriate recovery resources after an incident.
7. Communities often lack accessible educational resources and reliable aggregate information about emerging bullying patterns.

These problems demonstrate that bullying prevention and protection require more than a reporting form. They require a connected system involving individuals, communities, and authorized support personnel.

## 1.3 Proposed Solution

GUARDIAN provides eight integrated product features:

1. GUARDIAN Pulse — Emergency assistance and response coordination.
2. Witness Mode — Confidential and accessible incident reporting.
3. Early Warning — Aggregate incident trend monitoring.
4. Safe Zone — Verified support locations.
5. Recovery Journey — Voluntary victim recovery support.
6. GUARDIAN Academy — Interactive education and prevention.
7. Case Transparency — Authorized case progress tracking.
8. Community Network — Community participation and responder network.

These features are organized into three interconnected stages:

- PREVENT: Reduce the likelihood and impact of bullying.
- PROTECT: Help people report incidents and access assistance.
- RECOVER: Support victims after an incident.

Cross-cutting: Section 5.9 defines the operational model (coverage, triage, service levels) that all eight features depend on. Without it, the features describe what the software does but not who acts on it, and how fast.

---

# 2. PRODUCT VISION AND OBJECTIVES

## 2.1 Vision

To build a safer, more supportive, and more responsive community through technology, collective participation, and accessible protection services.

## 2.2 Mission

- Make incident reporting more accessible and confidential.
- Enable people to request help when facing immediate danger.
- Connect communities with verified assistance providers.
- Improve awareness and understanding of bullying.
- Support victims through voluntary recovery resources.
- Help authorized personnel understand community-level incident patterns.
- Encourage responsible participation in community protection.

## 2.3 Product Objectives

| Objective               | Intended Outcome                                                      |
| ----------------------- | --------------------------------------------------------------------- |
| Accessible reporting    | People can report incidents through clear and safe workflows          |
| Emergency coordination  | Assistance requests can be distributed to eligible participants       |
| Community participation | Members can contribute safely without requiring responder privileges  |
| Incident transparency   | Authorized users can understand relevant case progress                |
| Prevention              | Communities can access educational and aggregate trend information    |
| Recovery support        | Victims can access voluntary support resources                        |
| Privacy protection      | Sensitive identities and locations are disclosed only when authorized |

## 2.4 Success Principles

GUARDIAN must prioritize:

1. Human safety over engagement metrics.
2. Privacy over unnecessary data collection.
3. Verified information over assumptions.
4. Human judgment for sensitive case decisions.
5. Accessibility over unnecessary complexity.
6. Real functionality over simulated demonstrations.
7. Emotional comfort without compromising emergency usability.

---

# 3. TARGET USERS AND PERSONAS

**Personas vs. system roles.** Victim, Witness, and Family Member / Concerned Person are *situational personas*, not system roles. They describe a person's relationship to a specific incident. Every person with one of these personas is technically a MEMBER (Section 8), and the same person may hold different personas in different incidents. Only the roles in Section 8 carry permissions.

## 3.1 General Community Member

**Description:** Any registered or eligible platform user.

**Needs:**

- Access to safety information.
- Ability to report incidents.
- Ability to request emergency assistance.
- Ability to help other community members.
- Access to learning resources.

**Permissions:**

- Submit incident reports.
- Request SOS or HELP assistance.
- Participate in eligible community activities.
- Apply for responder verification.
- Access personal case information when authorized.

Important: Membership is not restricted to students, schools, universities, or institutions.

## 3.2 Victim

**Description:** A person experiencing bullying, harassment, intimidation, or other harmful behavior.

**Needs:**

- Safe and accessible reporting.
- Emergency assistance.
- Privacy and confidentiality.
- Control over communication preferences.
- Access to recovery resources.
- Visibility into relevant case progress.

**Design considerations:**

- Avoid judgmental language.
- Do not require unnecessary repeated explanations.
- Avoid making victim consent a prerequisite for a third party to submit a report.
- Do not notify victims about third-party reports before safety screening.

## 3.3 Witness

**Description:** A person who directly observes or otherwise becomes aware of an incident.

**Needs:**

- Ability to report an incident.
- Clear distinction between firsthand observation and secondhand information.
- Guidance on safe intervention.
- Ability to request help for someone else.

## 3.4 Family Member or Concerned Person

**Description:** A family member or another person who becomes aware of a possible incident.

**Needs:**

- Ability to submit a third-party report.
- Ability to provide relevant context.
- Protection of the victim's identity.
- Clear explanation of the reporting and follow-up process.

## 3.5 Prevention Volunteer

**Description:** A community member who contributes to prevention activities.

**Needs:**

- Access to educational resources.
- Information about community activities.
- Opportunities to participate in prevention programs.

A prevention volunteer does not automatically receive emergency dispatch privileges or victim location information.

## 3.6 Verified Emergency Responder

**Description:** A member whose responder profile has been verified by authorized personnel.

**Needs:**

- Availability controls.
- Incoming assistance requests.
- Authorized assignment details.
- Safe response instructions.
- Ability to accept or decline requests.
- Ability to report response completion.

Verification and availability are separate states.

## 3.7 Case Handler

**Description:** An authorized staff member responsible for reviewing and managing assigned cases.

**Needs:**

- Case queue.
- Case details.
- Safety screening tools.
- Follow-up workflows.
- Evidence access according to permissions.
- Case status management.
- Audit visibility.

## 3.8 Community Leader

**Description:** A member appointed by a Super Admin to organize one approved local support community.

**Needs:**

- A dedicated dashboard limited to their own community, with a clear link back to public GUARDIAN pages.
- Community membership and activity management.
- No access to incident cases, evidence, audit logs, responder verification, or victim location.

## 3.9 Super Administrator

**Description:** A platform-level administrator.

**Needs:**

- A platform dashboard that centralizes management links and platform-wide operational queues.
- Account and responder verification.
- Separate decisions on proposed community creation and Community Leader appointment.
- System configuration.
- Audit and platform-level insights.

## 3.10 Peer Supporter

**Description:** A verified, trained community member who offers non-clinical, text-based emotional support to people who ask for it.

**Needs:**

- Clear training and boundaries.
- Supervision and debriefing.
- A simple way to escalate danger.
- Protection of their own wellbeing.

A peer supporter is not a responder, counselor, or case handler. They receive no case, evidence, location, or identity data.

---

# 4. PRODUCT SCOPE

## 4.1 In Scope

The initial product includes:

- Account authentication and profile management.
- Unified community membership.
- Role and permission management.
- Emergency SOS and HELP requests.
- Community alerts.
- Verified responder dispatch.
- Incident reporting.
- Confidential and anonymous reporting options.
- Third-party reporting.
- Victim notification safety screening.
- Evidence submission.
- Verified support locations.
- Case progress tracking.
- Educational content.
- Recovery resources.
- Aggregate incident insights.
- Community participation.
- Responsive web interface.
- Indonesian and English localization.
- Accessibility and privacy controls.
- Emergency fallback guidance, case triage, and a defined operational coverage model (Section 5.9).
- Legal compliance baseline, data retention policy, and threat model (Sections 7.7-7.11).
- Quick Exit and discreet-use controls (6.6).
- Evidence integrity records and chain of custody (WITNESS-012).
- Alternative reporting channels through WhatsApp and SMS (WITNESS-013).
- Take-down assistance for harmful online content (RECOV-008).
- Moderated peer support, only once supervision capacity exists (COMM-009, COMM-010; P2).
- Annual public transparency report (WARN-010; P2).
- Community-contributed educational articles and moderated YouTube video resources (ACAD-009, ACAD-010).
- A separate administrator-verified education expert capability (COMM-011).

## 4.2 Out of Scope for Initial Release

The following capabilities must not be represented as fully operational unless separately implemented and validated:

- Guaranteed emergency-service response.
- Direct integration with government emergency dispatch.
- Guaranteed availability of physical responders.
- Automated legal determinations.
- Automated identification of perpetrators.
- AI-based determination of guilt.
- Medical or psychological diagnosis.
- Guaranteed physical safety of mapped routes.
- Fully automated victim safety decisions.
- Native iOS and Android applications (future enhancement only; see P2 in Section 12).
- Production-grade multi-region emergency infrastructure.
- Peer support presented as therapy, counseling, or crisis intervention.
- Guaranteed removal of content from third-party platforms.
- Forensic certification or guaranteed legal admissibility of evidence.

These may be considered future development opportunities.

---

# 5. CORE PRODUCT FEATURES

# 5.1 GUARDIAN PULSE

**Category:** PROTECT  
**Priority:** Critical

## Description

GUARDIAN Pulse is the emergency assistance feature that enables users to request immediate help when facing a potentially dangerous situation.

It coordinates nearby community participation and verified responder dispatch through two separate but connected channels.

## Functional Requirements

### PULSE-001: SOS Activation

Users must be able to activate an emergency SOS request.

The interface must:

- Provide a clear and accessible SOS action.
- Distinguish emergency SOS from non-emergency HELP requests.
- Display the current session state.
- Prevent accidental activation where possible without delaying genuine emergency requests.

### PULSE-002: Live Location Sharing

During an active SOS session, the user may share location information.

The system must:

- Request appropriate location permission.
- Display location-sharing status.
- Show the last successful location update.
- Indicate when location updates are unavailable.
- Stop sharing when the session ends or the user revokes permission.

The system must never display stale coordinates as live location.

### PULSE-003: Community Alert

All eligible nearby members who have opted in to Community Alerts may receive an emergency notification.

Ordinary community members receive:

- A coarse geographic area.
- General emergency category where appropriate.
- Safe digital assistance instructions.
- Relevant community assistance actions.

They must not receive:

- Victim identity.
- Exact coordinates.
- Private case evidence.
- Unnecessary personal details.

### PULSE-004: Verified Responder Dispatch

Verified responders who are currently available may receive eligible assistance requests.

The system must:

- Filter by responder verification.
- Filter by availability.
- Consider geographic proximity.
- Apply configurable dispatch radius.
- Support assignment acceptance and rejection.
- Prevent multiple conflicting primary assignments.

Precise victim location may only be disclosed to an authorized assigned responder when the relevant authorization conditions are satisfied.

### PULSE-005: Adaptive Geographic Dispatch

Dispatch targeting must adapt to the availability and density of eligible participants.

The system must distinguish:

- Nearby opted-in community members.
- Verified available responders.
- Assigned responders.

The system must support progressive expansion when sufficient response capacity is unavailable.

Expansion must be bounded and configurable.

Emergency fallback guidance must not wait for all expansion stages to finish.

### PULSE-006: Community Response Coordination

Community assistance may be digital or physical.

Digital contributions may include:

- Helping contact emergency services.
- Providing relevant verified local assistance information.
- Sharing relevant incident information through authorized channels.
- Applying for responder verification.

Physical assistance must be coordinated through verified responders.

A member cannot gain access to victim location information simply by applying to become a responder during an active incident.

### PULSE-007: Responder Assignment

The system should support:

- One primary assigned responder.
- An optional backup responder when justified.
- Assignment acceptance.
- Assignment cancellation.
- Response status updates.
- Resolution reporting.

The system must avoid unnecessary crowds or uncoordinated physical intervention.

### PULSE-008: Emergency Session States

The system supports the following state model:

- CREATED
- DISPATCHING
- RESPONDER_NOTIFIED
- ACCEPTED
- ASSISTANCE_IN_PROGRESS
- RESOLVED
- CANCELLED
- EXPIRED
- UNANSWERED
- ESCALATED

All transitions must be validated server-side.

### PULSE-009: Optional Safety Features

Where supported:

- Trusted contacts.
- Safe arrival confirmation.
- Battery-aware behavior.
- Offline assistance guidance.
- Alternative activation shortcuts.

An Android hardware trigger using a long press of the volume button is a proposed enhancement requiring native Android implementation and physical-device validation. It must not be represented as functional in an ordinary web application without proof.

### PULSE-010: Emergency Fallback and Out-of-Hours Behavior

From the moment an SOS is activated, and without waiting for dispatch to finish, the system must:

- Offer one-tap calling to the regional emergency number (112 by default in Indonesia, plus police 110), configurable per region, with the date the number was last verified.
- Show short, plain-language safety guidance (move to a safer place if possible, do not confront, keep the phone reachable).
- Show honest status: whether responders have been notified, whether any alert was only *sent* versus *delivered*, and whether a human reviewer is currently on duty (per OPS-001).
- Escalate according to OPS-004 when no responder accepts within the configured window.

The system must never state or imply that help is on the way unless a responder assignment has been accepted.

### PULSE-011: Notification Delivery Honesty

- Each responder alert tracks delivery state: SENT, DELIVERED (where the channel supports receipts), ACKNOWLEDGED.
- Alerts use multiple channels (Section 10.6). If a responder does not acknowledge within a configurable window, the system tries the next channel or the next eligible responder.
- The interface shows what actually happened, never what was merely attempted.

## Acceptance Criteria

- A member can create an SOS session.
- An active session displays accurate state.
- Eligible community members receive only authorized coarse alerts.
- Unverified responders cannot access responder-only information.
- Verified responders can accept or decline eligible assignments.
- Precise location is protected.
- Session completion revokes unnecessary location access.
- Concurrent assignment attempts cannot create conflicting primary responders.
- Unavailable network or location conditions are represented honestly.
- Emergency fallback guidance appears immediately on activation, even when dispatch fails.
- The interface never claims help is coming before an assignment is accepted.
- Unacknowledged responder alerts trigger the next delivery channel or responder.

---

# 5.2 WITNESS MODE

**Category:** PROTECT  
**Priority:** Critical

## Description

Witness Mode enables victims, witnesses, families, and concerned people to report suspected bullying and harmful incidents through a structured and privacy-conscious reporting workflow.

The feature recognizes that victims may not always be ready or able to report incidents themselves.

## Functional Requirements

### WITNESS-001: Eligible Reporters

The following parties may submit reports:

- Victims.
- Direct witnesses.
- Family members.
- Other people who know about an incident.

The system must classify the reporter's relationship to the incident.

Direct witnesses and people receiving secondhand information must not be treated as equivalent sources.

### WITNESS-002: Reporting Identity

The reporting process supports three identity modes:

**Open**

- Reporter identity is included in the report.
- Authorized staff may use it for follow-up.

**Confidential**

- Reporter identity is known to the system and authorized personnel.
- Identity is hidden from unauthorized parties.

**Anonymous**

- Reporter identity is not required.
- Follow-up and verification may be limited.

The reporting interface must explain the consequences of each option.

### WITNESS-003: Third-Party Reporting Without Victim Consent

A report may be submitted without the victim's consent.

Victim consent is not a prerequisite for accepting a third-party report.

However, report submission and victim notification are separate processes.

### WITNESS-004: Victim Safety Screening

Before notifying the victim, the case must undergo a safety assessment.

The assessment must consider:

- Potential retaliation.
- Device or account monitoring.
- Perpetrator proximity or control.
- Unsafe communication channels.
- Family or household risks.
- Age and vulnerability considerations.
- Safe communication timing and preferences.

A designated authorized human case handler must make or approve the notification decision.

Automated risk indicators may support the assessment but must not independently authorize victim notification.

### WITNESS-005: Notification Decisions

Possible outcomes:

- SAFE_TO_CONTACT.
- DEFER_CONTACT.
- CONTACT_REQUIRES_ADDITIONAL_ASSESSMENT.

The system must record:

- Decision maker.
- Decision timestamp.
- Assessment rationale.
- Planned follow-up.
- Relevant safety measures.

A deferred notification must not prevent appropriate emergency protection or case review.

### WITNESS-006: Incident Information

The reporting form may collect:

- Incident category.
- Description.
- Approximate time.
- Location where appropriate.
- Source of information.
- People involved where known.
- Relevant context.
- Evidence where appropriate.

Avoid requesting unnecessary personal information.

### WITNESS-007: Evidence Submission

Evidence submission must:

- Validate supported file types.
- Apply file size limits.
- Verify actual file content.
- Store files outside publicly accessible directories.
- Enforce authorization on downloads.
- Maintain appropriate audit records.

The system must discourage unauthorized publication or distribution of victim images and private evidence.

### WITNESS-008: Reporting Confirmation

After submission, users must receive:

- Confirmation of successful submission.
- Report reference.
- Explanation of the next steps.
- Expected communication channels where applicable.

The system must not claim that a report is proven simply because it has been submitted.

### WITNESS-009: Case Priority and Service Levels

- Every report is triaged into a priority level (CRITICAL, HIGH, STANDARD, LOW) as defined in OPS-002.
- Automated triage may only *suggest* a priority; a human case handler confirms it. When uncertain, the system defaults to the higher priority.
- The reporter may mark a report as urgent. If the reporter indicates danger right now, the form immediately shows SOS and emergency-number options before anything else.
- The confirmation screen (WITNESS-008) states the expected first-response time for the assigned priority and clearly states that a report is not an emergency request.

### WITNESS-010: Anonymous Reporter Technical Protection

- No IP address, device fingerprint, or account link is stored with an anonymous report in any data store or log accessible to case staff.
- Abuse protection for anonymous submissions uses short-lived, salted, rotating tokens rather than persistent identifiers.
- Metadata (for example EXIF location and device data) is stripped from uploaded evidence by default.
- The interface warns that the report text or evidence itself may reveal the reporter, so anonymity cannot be absolute.
- Anonymous reporters follow up through the access code described in CASE-007.

### WITNESS-011: Report Integrity and Misuse Handling

- A submitted report never automatically creates consequences for any named person.
- Reports suspected to be malicious are reviewed by a human before any sanction. Sanctions are proportionate and appealable.
- Good-faith reporters are protected from penalties even when a report is not substantiated.

### WITNESS-012: Evidence Integrity and Chain of Custody

- **Hash at receipt:** the server computes a SHA-256 hash of every uploaded file, and records the server timestamp (UTC), file size, validated file type, and uploader reference (or anonymous token).
- **Metadata stripping:** for anonymous reports, metadata is removed (WITNESS-010). The hash of the file *as received* and the hash of the stored processed copy are both recorded, with a note that processing occurred, so the chain stays explainable without keeping identifying metadata.
- **Access log:** every view, download, export, and transfer is written to an append-only, tamper-evident log (hash-chained entries) that records who, when, and the stated purpose.
- **Verification:** a handler can verify a stored file against its recorded hash. A mismatch raises an alert and is escalated to a supervisor.
- **Export package:** authorized staff can produce a package for an official body containing the evidence, a hash manifest, and the access log. Each export needs supervisor approval and is logged.
- **Capture guidance:** the form tells reporters how to capture useful evidence safely (screenshot including date and account name, save the link, do not respond to the perpetrator, do not forward or re-share content).
- **Sexual imagery of minors:** the form warns users not to upload or forward it. Any file suspected to contain it is quarantined, hidden from general handler previews, and handled only by designated safeguarding staff under the escalation protocol in 7.9.
- **Honest limits:** the platform's integrity record shows that a file has not changed since receipt. It does not prove the content is authentic or legally admissible, and it does not replace forensic examination.
- **Optional (P2):** external trusted timestamping of hash records.

### WITNESS-013: Alternative Reporting Channels (WhatsApp and SMS)

Purpose: lower the barrier for people who cannot or will not open the web application.

- **Intake flow:** a person messages the official number and receives a neutral reply with three options: continue in chat with a few guided questions, receive a single-use expiring link to the full form (with evidence upload), or see emergency instructions.
- **Identity:** a phone number is an identifier. Reports through these channels can be Open or Confidential, never Anonymous, and the bot says so before collecting anything. People who want anonymity are directed to the public anonymous web form.
- **Data minimization:** by default the chat collects only category, a short description, and a safe contact preference. Names of people involved and images are requested only through the secure web link.
- **Danger now:** any danger-related menu choice or keyword immediately returns emergency numbers and the SOS link. The channel is not an emergency service and says so.
- **Honest expectations:** the auto-reply states the expected first-response time for the assigned priority (OPS-002) and that the channel is not monitored continuously unless coverage tiers say otherwise (OPS-001).
- **Discreet messaging:** no case details or names appear in outbound messages (CASE-004).
- **Spoofing and abuse:** sender numbers are untrusted until ownership is confirmed with a one-time code; rate limits apply; staff messages come only from the verified official number, and users are told how official messages look.
- **Provider controls:** a data processing agreement with each messaging provider, message content moved into the case record and purged from provider logs where possible, retention per 7.8, and a STOP command for opting out.
- **Staff handling:** handlers reply only through the approved console, never from personal phones.

## Acceptance Criteria

- Eligible reporters can submit incidents.
- All three identity modes are supported.
- Third-party reporting does not require victim consent.
- Reporter identity and victim identity are handled separately.
- Safety screening is required before victim notification.
- Emergency protection is not blocked by deferred notification.
- Evidence is protected by authorization.
- Reports are not publicly accessible.
- Every evidence file has a recorded hash, and every access is logged.
- Reports through messaging channels are never labeled anonymous and never expose case details in messages.

---

# 5.3 EARLY WARNING

**Category:** PREVENT  
**Priority:** High

## Description

Early Warning analyzes aggregate incident information to help authorized personnel identify emerging patterns and potential increases in bullying activity.

The initial implementation should prioritize transparent, explainable, rule-based analytics rather than unsupported AI predictions.

## Functional Requirements

### WARN-001: Aggregate Counts
Show incident counts by category and period. Duplicate reports merged by a case handler are excluded; unverified reports are counted separately and labeled.

### WARN-002: Geographic Patterns
Show geographic patterns only at a coarse level (for example sub-district or institution) and only where at least **5 reports** exist per category, area, and period cell (configurable minimum). Cells below the threshold display "<5" and are never broken down further.

### WARN-003: Time-Based Trends
Show weekly and monthly trends per category.

### WARN-004: Period Comparison
Compare the current period against the previous period and the same period a year ago where data exists.

### WARN-005: Data Quality and Confidence
Show the share of unverified, duplicate, and incomplete reports, and a confidence indicator for each chart, so low-quality data is visibly low confidence.

### WARN-006: Rule-Based Flags
Flag a category-and-area pair for human review when its weekly count exceeds the mean plus two standard deviations of the preceding 8 weeks **and** reaches at least 5 reports (both parameters configurable). Every flag displays the rule, inputs, and threshold that produced it. No machine-learning prediction is used in the initial release.

### WARN-007: Human Review of Flags
Flags are routed to a CASE_HANDLER in scope or SUPER_ADMIN. The reviewer records a disposition (REVIEWED_NO_ACTION, ACTION_PLANNED, FALSE_SIGNAL). Flags are never presented as proof of wrongdoing.

### WARN-008: Configurable Thresholds
SUPER_ADMIN may adjust thresholds within approved bounds. All changes are audited.

### WARN-009: Access and Re-identification Control
Detailed insights require authorization. Exports contain aggregates only. Overlapping aggregates that would allow subtraction-based re-identification are prevented through complementary suppression.

### WARN-010: Annual Public Transparency Report

At least once a year the platform publishes a transparency report in Bahasa Indonesia and English.

Contents:

- Report counts by category, in bands or rounded values, only above the minimum aggregation threshold (WARN-002).
- Distribution of reports by priority, and median and 90th-percentile time to first acknowledgement compared with the OPS-002 targets.
- Service-level adherence and the number of breaches.
- Aggregate SOS sessions and outcomes (resolved, unanswered, escalated).
- Responder and peer supporter participation numbers.
- Privacy and security incidents and breaches: number, nature, and remediation.
- Data quality notes, limitations, and changes to policy or methodology.

Rules:

- The report never contains case details, small cells, or anything that could identify a person or an institution.
- Institution-specific versions are published only with that institution's consent.
- Legal, privacy, and safeguarding reviewers check the report, and SUPER_ADMIN approves it.
- Methodology and definitions are published with the report, and corrections are listed in a change log.

## Privacy Requirements

- Do not publicly expose precise incident locations.
- Do not publicly identify suspected perpetrators.
- Apply minimum aggregation thresholds.
- Account for duplicate and unverified reports.
- Avoid presenting correlation as causation.
- Preserve institutional and staff access boundaries.

## Acceptance Criteria

- Authorized staff can view aggregate trends.
- Charts reflect actual underlying data.
- Low-volume data is appropriately protected.
- Alerts are explainable.
- No automated guilt determination occurs.

---

# 5.4 SAFE ZONE

**Category:** PROTECT  
**Priority:** High

## Description

Safe Zone helps users find relevant assistance locations and support facilities.

## Functional Requirements

The system may display verified:

- Security posts.
- Healthcare facilities.
- Protection services.
- Social services.
- Trusted assistance facilities.
- Other relevant support locations.

Each location should provide:

- Name.
- Category.
- Address.
- Contact details where available.
- Operating hours where verified.
- Verification status.
- Source of information.
- Last verification date where available.

## Navigation

Users may navigate to a verified location using supported mapping services.

The platform must not claim that a route is guaranteed safe unless the claim is supported by validated information.

## Requirement Details

### ZONE-001: Discovery
Users can browse and filter locations on a map and list by category, distance, and verification status, and can open a location's details.

### ZONE-002: Required Metadata
Each location record stores name, category, address, coordinates, verification status, information source, and last verification date. Contact details and operating hours are stored only when verified; missing values display as "Not available" and are never guessed.

### ZONE-003: Verification Workflow
- Statuses: VERIFIED, UNVERIFIED, STALE, SUSPENDED.
- A location becomes STALE when its last verification is older than 12 months (configurable) and is visibly labeled as such.
- Authorized staff verify locations by contacting the facility or checking an official source, and record the source.
- User-suggested locations or corrections enter a review queue and appear as UNVERIFIED until a staff member verifies them.

### ZONE-004: Navigation
Navigation opens an external mapping service. The interface states that route safety is not guaranteed.

### ZONE-005: Contact Actions
Where a verified phone number exists, the location offers one-tap call.

### ZONE-006: Low-Connectivity Behavior
The most recently loaded verified list is cached for offline viewing and labeled with its last-updated time.

## Acceptance Criteria

- Users can discover available assistance locations.
- Verification status is visible.
- Unverified data is not presented as verified.
- Location information can be updated.
- Missing operating hours are not invented.

---

# 5.5 RECOVERY JOURNEY

**Category:** RECOVER  
**Priority:** High

## Description

Recovery Journey provides optional and private support resources for people recovering from bullying and related experiences.

It supports individual reflection and access to assistance without presenting GUARDIAN as a medical treatment platform.

## Functional Requirements

- Voluntary emotional check-ins.
- Private journaling.
- Recovery learning materials.
- Personal progress overview.
- Optional reminders.
- Professional support referrals.
- Privacy controls.

## Privacy Requirements

- Journal entries must be private by default.
- Case handlers and responders must not automatically receive journal access.
- Participation must be voluntary.
- Users must understand how their information is stored and used.
- Deletion and export policies must be clearly communicated.

## Requirement Details

### RECOV-001: Check-Ins
Optional emotional check-ins use plain language, are skippable, and are never scored as a diagnosis.

### RECOV-002: Private Journal
Journal entries are private by default and encrypted at rest at field level. No staff role, responder, or administrator can read them. They are never scanned or analyzed by automated systems.

### RECOV-003: Export and Deletion
Users can export their check-ins and journal and can delete any entry or all entries. Deletion is permanent and completes within 30 days (see 7.8).

### RECOV-004: Need Help Now
A persistent "I need help now" action is visible throughout Recovery Journey. It shows emergency numbers and crisis support contacts (for example the national child and family support line SAPA 129 and 112), and links to SOS. Using it does not notify any staff. Numbers are verified per OPS-005.

### RECOV-005: Referral Directory
Professional referrals (counselors, psychologists, protection services) are listed separately from educational content, show verification date and source, and are labeled as external services.

### RECOV-006: Discreet Reminders
Reminders are optional and use neutral wording (for example "Time for your check-in"), so lock-screen text cannot reveal the nature of the app or the user's situation.

### RECOV-007: No Engagement Pressure
No streaks, scores, or nudges that pressure disclosure. Metrics for this feature follow Section 13.

### RECOV-008: Take-Down Assistance

Help for people harmed by online content (cyberbullying, impersonation, non-consensual intimate images, doxxing).

- **Platform guides and templates:** for major platforms (for example Instagram, TikTok, Facebook, WhatsApp, YouTube, X, Telegram), show where to report, which category to choose, and a ready-to-copy report text in Bahasa Indonesia and English. Each guide shows its last verification date and is re-verified at least every 6 months because platform processes change.
- **Report helper:** the user picks a platform and type of content, and the system generates the report text. The user submits it themselves. The platform does not scrape or submit anything on the user's behalf.
- **Evidence first:** the helper reminds users to capture evidence before blocking or reporting, linking to WITNESS-012, and never to re-share harmful content.
- **Intimate images:** guidance not to forward the content, how hash-based removal services work (noting that some services are age-limited), and a path to staff support. Sexual imagery of a minor follows the protocol in WITNESS-012 and 7.9.
- **Account safety checklist:** blocking, privacy settings, and account security steps per platform.
- **Staff help:** the user may ask staff to help coordinate a take-down. Sextortion and intimate-image cases enter the HIGH priority queue at minimum.
- **Honesty:** the product states that removal is decided by each platform, that timing is not guaranteed, and that the guidance is not legal advice.
- **Privacy:** generated text is created on the user's device where possible and is not stored unless the user chooses to save it.

## Acceptance Criteria

- Users can access recovery resources voluntarily.
- Private journal content is protected.
- No automated diagnosis is presented.
- Professional referrals are distinguishable from general educational content.

---

# 5.6 GUARDIAN ACADEMY

**Category:** PREVENT  
**Priority:** Medium–High

## Description

GUARDIAN Academy provides interactive education about bullying prevention, safe intervention, digital safety, and community protection.

## Functional Requirements

- Learning paths.
- Educational articles and moderated video resources.
- Learning progress.
- Read/watched completion indicators.
- Optional achievements.
- Role-relevant learning materials.

Potential learning paths:

- Understanding bullying.
- Recognizing harmful behavior.
- Safe bystander intervention.
- Cyberbullying awareness.
- Supporting victims.
- Digital privacy and safety.
- Responsible community participation.

## Requirement Details

### ACAD-001: Learning Paths
Learning paths contain ordered modules with estimated duration, and are tagged by relevant audience (all members, volunteers, responders, staff).

### ACAD-002: Article and Video Resources
Each learning path provides accessible reading materials and curated educational videos. Articles have clear headings and practical takeaways; videos identify their source and may be opened or embedded when supported.

### ACAD-003: Progress Tracking
Progress is stored per user and visible only to that user and, for mandatory paths, to authorized verifiers (completion status only, not answers).

### ACAD-004: Safe Responder Path
A mandatory "Safe Responder" path covers de-escalation, no-confrontation rules, privacy and confidentiality, evidence handling, legal limits, and personal safety. Completion is required before responder verification (COMM-003).

### ACAD-005: Scenario Safety Rules
Scenarios always model the safest effective action (leave, call for help, document safely) and never reward physical confrontation.

### ACAD-006: Content Review
Educational content is reviewed by a qualified subject matter reviewer (for example a psychologist or child-protection practitioner) before publication and at least every 12 months. Each module shows its last review date.

### ACAD-007: Low-Bandwidth Access
Modules work on low-bandwidth connections, with text-first rendering and optional media.

### ACAD-008: Peer Supporter Path

A mandatory path for peer supporters covering active listening, trauma-informed communication, boundaries, confidentiality and its limits, recognizing risk, escalation steps, safeguarding of minors, and self-care. It includes assessed practice scenarios and supervised trial conversations before the supporter goes live.

### ACAD-009: Community Education Library

- The Academy presents role-relevant articles and video resources, not question-and-answer quizzes as its primary learning experience.
- Published video resources use a validated YouTube video ID and a privacy-enhanced embed. The interface explains how to copy a YouTube share link and states that externally hosted videos remain subject to YouTube availability and accessibility.
- Content is categorized for people experiencing bullying, witnesses, parents/supporters, educators/staff, and general community members; Indonesian and English versions are supported.
- Members may submit articles. Every submission remains pending until approved by an administrator or a verified prevention volunteer or verified education expert.
- Only administrators and verified prevention volunteers or education experts may submit videos.
- The submitter cannot approve their own content. Rejected submissions remain private to the submitter and reviewers.
- Progress records whether a member marked an article read or a video watched; it is not represented as a quiz score or proof of competency.

### ACAD-010: Content Review and Video Safety

- Reviewers check factual accuracy, safeguarding language, source suitability, privacy, and whether advice encourages confrontation or unsafe intervention.
- YouTube links are restricted to recognized YouTube URL formats; arbitrary external iframe URLs are not accepted.
- Published content records its submitter, reviewer, review time, and decision. Review actions are auditable.
- A video that is private, age-restricted, removed, or unavailable is clearly identified as externally unavailable; the platform does not claim to host or own it.

## Acceptance Criteria

- Users can access learning paths.
- Learning progress is tracked accurately.
- Articles and videos are accessible and categorized for the intended audience.
- Scenarios do not encourage unsafe real-world intervention.
- Educational content is accessible on mobile devices.

---

# 5.7 CASE TRANSPARENCY

**Category:** PROTECT  
**Priority:** High

## Description

Case Transparency allows authorized users to understand the progress of reports without exposing sensitive investigation information.

## Functional Requirements

- Case list.
- Case details.
- Status timeline.
- Relevant status notifications.
- Follow-up requests.
- Authorized communication.
- Reopening or appeal workflow where supported.

Potential case statuses:

- SUBMITTED.
- UNDER_REVIEW.
- FOLLOW_UP_REQUIRED.
- ACTION_TAKEN.
- CLOSED.

The exact status model must align with the existing backend workflow.

## Privacy Requirements

Users must not receive:

- Internal investigation notes.
- Unauthorized evidence.
- Confidential reporter identity.
- Private information belonging to other parties.
- Unnecessary details about staff deliberations.

Emergency SOS session status must remain separate from incident case status.

## Requirement Details

### CASE-001: Case List
Users see only cases they are authorized to see, identified by report reference.

### CASE-002: Status Model and Visibility
Statuses: SUBMITTED, UNDER_REVIEW, FOLLOW_UP_REQUIRED, ACTION_TAKEN, CLOSED. Each status has a plain-language explanation. Reporters, victims, and staff may see different levels of detail for the same status, according to the privacy rules above.

### CASE-003: Status Timeline
A timeline shows each status change with a timestamp and a user-safe description.

### CASE-004: Discreet Notifications
Notifications contain no case content or names, only neutral wording (for example "You have an update"), and respect the communication preferences and safety decisions recorded under WITNESS-005.

### CASE-005: Follow-Up Requests
Staff can request more information through an authorized in-platform channel. Reporters can respond or decline without prejudice to the case.

### CASE-006: Reopen and Appeal
A reporter or victim can request a case review or reopening after closure. The request is reviewed by a handler other than the one who closed the case, within the standard service level in OPS-002.

### CASE-007: Anonymous Reporter Access Code
Anonymous reporters receive a report reference and a one-time secret access code shown once at submission. The code is stored only as a hash and allows status checks and anonymous two-way messaging without an account. The interface warns that a lost code cannot be recovered.

### CASE-008: Update Cadence
Open cases show a status update or a "still under review" notice at least every 7 days.

## Acceptance Criteria

- Users can view authorized case progress.
- Status changes are recorded.
- Notifications do not expose sensitive information.
- Case visibility follows existing authorization rules.

---

# 5.8 COMMUNITY NETWORK

**Category:** PREVENT / PROTECT  
**Priority:** Medium–High

## Description

Community Network connects members, prevention volunteers, and verified responders through structured community participation.

## Functional Requirements

- Community overview.
- Member participation.
- Prevention activities.
- Volunteer applications.
- Responder verification.
- Responder availability.
- Training information.
- Verified contributions.

## Participation Model

All ordinary accounts remain MEMBERS.

Additional capabilities are separate:

- Prevention volunteer capability.
- Verified emergency responder capability.
- Super Admin administration and scoped Case Handler review.

Being a member does not automatically provide responder privileges.

Being a prevention volunteer does not automatically provide access to victim location data.

## Contribution Principles

Do not reward users based on:

- Number of emergencies attended.
- Number of victims encountered.
- Number of incident reports submitted.
- Public popularity around sensitive incidents.

Prefer recognition based on:

- Training completion.
- Prevention participation.
- Verified community contributions.
- Safe protocol compliance.

## Requirement Details

### COMM-001: Membership
Any eligible person can register as a MEMBER without institutional affiliation.

### COMM-002: Volunteer Applications
Members can apply as prevention volunteers. Approval grants prevention-activity access only, never location or dispatch data.

### COMM-003: Responder Verification Procedure

1. **Eligibility:** age 18 or older, MEMBER in good standing, no active suspension.
2. **Identity check:** authorized staff verify a government ID. ID images are deleted after verification (see 7.8); only the verification outcome is kept.
3. **Screening:** reference or institutional endorsement; self-declaration of no violent or child-related offences, verified through official clearance (for example SKCK) where law and policy permit; check against internal sanction lists.
4. **Training:** complete the Safe Responder path (ACAD-004) with a passing score.
5. **Agreements:** accept the code of conduct, confidentiality terms, and responder terms (7.10).
6. **Interview or orientation** with authorized staff.
7. **Approval:** two authorized staff members approve independently (four-eyes principle). No approver may approve someone they have a declared relationship with. The decision and rationale are logged.
8. **Probation:** a configurable probation period during which the responder serves only as backup.
9. **Re-verification:** every 12 months and after any incident or complaint.

Responder profile states: APPLIED, SCREENING, TRAINING, INTERVIEW, APPROVED, PROBATION, ACTIVE, SUSPENDED, REVOKED. Verification state and availability state remain separate.

### COMM-004: Availability
Responders set availability explicitly. Availability auto-expires after a configurable number of hours so stale "available" states cannot cause dispatch to unreachable people.

### COMM-005: Recognition Rules
Recognition is based only on training completion, prevention participation, verified contributions, and protocol compliance, per the contribution principles above.

### COMM-006: Responder Safety
Responders receive de-escalation-only instructions, a "responder needs help" action, and an end-of-assignment check-in. A responder who does not check in after an assignment triggers a welfare follow-up.

### COMM-007: Suspension, Revocation, and Appeal
Staff can suspend or revoke responder status immediately with a reason code. Access to dispatch data ends instantly. The responder can appeal, and appeals are reviewed by staff not involved in the original decision.

### COMM-008: Code of Conduct
A written code of conduct defines prohibited behavior (for example confrontation, recording victims, sharing information outside the platform), and violations are handled through COMM-007.

### COMM-009: Peer Supporter Capability

*Priority P2. Launch only when supervision capacity exists.*

- A separate verified capability. It grants no dispatch, no location data, no case data, no evidence access, and no identity data.
- **Eligibility:** age 18 or older in the initial release, MEMBER in good standing.
- **Verification:** identity check, screening, agreements, interview, and two-person approval, following the corresponding steps of COMM-003.
- **Training:** complete ACAD-008 and supervised trial conversations.
- **Supervision:** each supporter has a named supervisor (a qualified counselor or authorized staff member), regular debriefs, limits on concurrent conversations and weekly hours, and wellbeing check-ins.
- **Re-verification** every 12 months. Suspension and appeal follow COMM-007.

### COMM-010: Peer Support Conversations

- **Voluntary and pseudonymous:** users start a conversation themselves and may use a display name. Supporters see only that name.
- **Moderated text only:** in-platform text chat with no images, files, or links by default, and no exchange of contact details or off-platform contact.
- **Clear notice at the start:** this is peer support, not therapy or an emergency service; the limits of confidentiality; that conversation logs are kept for 90 days and read only on escalation, complaint, or safeguarding trigger by authorized safeguarding staff. This is separate from Recovery Journey data, which is never read (RECOV-002).
- **Not a crisis channel:** emergency numbers and "I need help now" stay visible throughout.
- **Supporter conduct:** listen and support. No diagnosis, no medication advice, no promises of absolute confidentiality, no investigating, and no asking for details about perpetrators.
- **Escalation:** an "Escalate" action alerts the on-call handler (OPS-001), who acknowledges within 5 minutes. Escalation applies to imminent danger, abuse of a child, and risk of self-harm. Users are told that escalation may happen and are informed when it is safe to do so.
- **Separation:** supporters never see a user's reports, cases, or journal. Any link between a conversation and a report exists only if the user chooses to create it.
- **User controls:** end the conversation at any time, block a supporter, report misconduct, and give optional feedback.
- **Honest availability:** if no supporter is available, the product says so and offers other resources, with no fake waiting queue.

### COMM-011: Education Expert Capability

- Education experts are a capability separate from prevention volunteers and responder profiles.
- Members apply with an expertise area and relevant qualifications/experience summary; sensitive identity documents are not collected through the public application form.
- An authorized administrator approves or rejects the application and records a review note and timestamp.
- Verified education experts may submit education articles/videos and review other members' education submissions. They cannot approve their own submissions.
- This capability grants no access to incident cases, evidence, SOS dispatch, or victim location.

### COMM-012: Supported Community Proposals

- Any signed-in account may submit one pending community proposal with a name, area served, and written proposal.
- The proposer cannot endorse their own proposal. Each other registered account may endorse it once; endorsements may be withdrawn while the proposal is pending.
- A Super Admin may approve community creation only after at least five distinct accounts other than the proposer have endorsed it.
- Super Admin decisions to create the community and appoint the proposer as Community Leader are separate. A community may be approved without appointing its proposer; that community remains without a leader until a later Super Admin appointment.
- On approval, the proposer and endorsers become members. If appointed, the proposer receives the Community Leader role.

### COMM-013: Community Membership and Leader Scope

- Members may browse active communities, join or leave them, and register for activities only when they satisfy the activity's existing eligibility requirements and belong to its community.
- A Community Leader may manage only the community to which they were appointed: its activities, registrations, and membership. Member names may be shown for community management, but personal contact details are not disclosed.
- Community Leaders do not receive case, evidence, audit, responder-verification, or victim-location access by virtue of their role.
- Community Leaders retain ordinary GUARDIAN member capabilities and can return to public GUARDIAN pages from their dashboard.

### COMM-014: System Role Separation

- System roles are MEMBER, CASE_HANDLER, COMMUNITY_LEADER, and SUPER_ADMIN. Prevention volunteer, education expert, and verified responder remain separate verified capabilities, not system roles.
- CASE_HANDLER manages case work within the assigned case scope. SUPER_ADMIN controls platform-wide administration, verifies capabilities, reviews community proposals, and appoints Community Leaders.
- Community proposals, community decisions, leader appointments, and membership changes are auditable.

## Acceptance Criteria

- Responder verification follows all steps in COMM-003, including two-person approval.
- Members can participate without becoming responders.
- Responder verification is separate from availability.
- Unverified users cannot receive restricted dispatch data.
- Community activities respect privacy.
- Contributions are not based on emergency exploitation.

---

# 5.9 OPERATIONS, COVERAGE AND SERVICE LEVELS

**Category:** PROTECT (cross-cutting)  
**Priority:** Critical

## Description

Software alone does not protect anyone. This section defines who acts on reports and emergencies, how quickly, and what the product must say honestly when humans are unavailable. All times below are initial targets to be calibrated during the pilot against actual staffing.

## Requirements

### OPS-001: Coverage Model

| Tier | Who | Availability | Responsibility |
| ---- | --- | ------------ | -------------- |
| 0 | Automated system | 24/7 | Emergency fallback guidance, emergency numbers, session state handling, safe digital assistance. Never makes sensitive decisions. |
| 1 | On-call case handler (primary and secondary) | 24/7 for CRITICAL items | Acknowledge and triage critical reports and unanswered SOS sessions. |
| 2 | Case handlers | Defined business hours (extended hours for HIGH) | Review, safety screening, follow-up for HIGH, STANDARD, LOW. |
| 3 | Supervisor (CASE_HANDLER, then SUPER_ADMIN) | Business hours plus on-call for breaches | Handle SLA breaches, appeals, conflicts of interest. |

If 24/7 human coverage is not staffed in a deployment, the interface must say so plainly (for example "Human review is not available right now. Please call 112 for emergencies.") and must not claim continuous human monitoring.

### OPS-002: Triage Priorities and Service Levels

| Priority | Typical criteria | First human acknowledgement | Safety screening decision | Status updates to reporter |
| -------- | ---------------- | --------------------------- | ------------------------- | -------------------------- |
| CRITICAL | Imminent physical danger; sexual violence; minor at serious risk; expressed self-harm risk; SOS unanswered | 15 minutes, 24/7 | Before any victim contact, and within 1 hour | On resolution of the immediate danger |
| HIGH | Ongoing violence or threats; extortion, sextortion, doxxing; repeated harassment of a minor | 4 hours | 24 hours | At least every 3 days |
| STANDARD | Bullying without immediate danger | 1 business day | 3 business days | At least every 7 days |
| LOW | Information-only, general concern, duplicates | 5 business days | As needed | On closure |

Case review requests (CASE-006) follow STANDARD times.

### OPS-003: Clocks and Breach Handling
- The service-level clock starts at report submission and pauses only while waiting for the reporter.
- Items nearing 75% of their target appear highlighted in the handler queue.
- A breached item is automatically escalated to a supervisor and logged for review.
- A dashboard shows queue age, breaches, and workload per handler.

### OPS-004: Unanswered SOS Handling
- Fallback guidance is shown at activation (PULSE-010).
- If no responder accepts within a configurable window (default 120 seconds), the session becomes UNANSWERED, the user is prompted again to call the emergency number, and the on-call handler is alerted.
- The on-call handler acknowledges within 5 minutes and may escalate the session (ESCALATED), including coordinating contact with official emergency services through available channels.
- The platform never records a session as resolved unless the user confirms safety or an authorized responder or handler documents resolution.

### OPS-005: Emergency Contact Data
Emergency and support numbers are configured per region, shown with a verification date, re-verified at least every 6 months, and tested before each release. Numbers referenced in this PRD (112, 110, SAPA 129) must be confirmed current before launch.

### OPS-006: Runbooks and Drills
Written runbooks exist for safety screening, critical escalation, responder incidents, false reports, outages, and data breaches. A drill in a clearly marked test environment is run at least quarterly. Test sessions are labeled and can never dispatch to real responders (see Section 15).

### OPS-007: Incident Response
A documented incident response plan covers platform outages and data breaches, including user and regulator notification within the legal time limits in 7.7 and a user-facing outage notice that points to emergency numbers.

### OPS-008: Staff Vetting and Training
Case handlers and administrators complete safeguarding, confidentiality, and trauma-informed communication training, sign confidentiality agreements, and are vetted according to policy before receiving access. Access is reviewed every 6 months.

---

# 6. GLOBAL USER EXPERIENCE REQUIREMENTS

## 6.1 Design Philosophy

The interface must communicate:

- Safety.
- Hope.
- Empathy.
- Trust.
- Clarity.
- Empowerment.
- Community.

The product must not make users feel intimidated or judged.

## 6.2 Visual Identity

Design direction:

**Warm & Hopeful — A Place Where Everyone Feels Safe**

Primary palette:

| Color         | Hex     |
| ------------- | ------- |
| Soft Sky Blue | #B9DCEB |
| Soft Sage     | #B8D4BE |
| Warm Peach    | #F5C5B2 |
| Soft Sunshine | #F6DF9B |
| Warm Ivory    | #FFF9F0 |
| Calm Blue     | #426477 |
| White         | #FFFFFF |

Design requirements:

- Warm neutral backgrounds.
- Clear typography.
- Consistent component hierarchy.
- Subtle shadows and borders.
- Purposeful animation.
- Friendly but professional illustrations.
- Responsive navigation.
- High contrast for important information.

Suggested typography: Plus Jakarta Sans or a suitable existing font.

## 6.3 Localization

The application should support:

- Bahasa Indonesia.
- English.

All relevant user-facing strings must be translated, including:

- Navigation.
- Buttons.
- Forms.
- Validation messages.
- Notifications.
- Accessibility labels.
- Status messages.
- Empty states.
- Error states.

Authenticated users should retain their language preference. Guest preference should persist according to the existing application architecture.

## 6.4 Responsive Design

Support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Target viewport testing:

- 1440px.
- 1280px.
- 1024px.
- 768px.
- 390px.
- 375px.

Critical actions must remain accessible on small screens.

## 6.5 Accessibility

Target WCAG 2.2 AA where applicable.

Requirements:

- Keyboard navigation.
- Visible focus indicators.
- Semantic HTML.
- Accessible form labels.
- Sufficient color contrast.
- Screen-reader-friendly status updates.
- Reduced motion.
- Adequate touch target sizes.

## 6.6 Discreet Use and Quick Exit

People at risk may be using a shared or monitored device. The interface must make it easy to leave quickly and avoid revealing why the user is here.

### UX-001: Quick Exit
- A persistent Quick Exit control is on every screen, with a large touch target on mobile and a documented keyboard shortcut on desktop.
- One activation immediately replaces the page with a neutral website (configurable, for example a weather or news site) so the Back button does not return to a sensitive page, and clears in-memory sensitive state in the browser. Server data is not deleted. An option can also sign the user out.
- **During an active SOS session,** Quick Exit becomes "Hide screen": it covers the interface with a neutral screen and keeps the session and location sharing running, because navigating away would stop browser location sharing. The user can return with a simple gesture.
- The product states honestly that Quick Exit cannot erase device history and shows short guidance on private browsing and clearing history.

### UX-002: Discreet Appearance
- Neutral page titles and an optional neutral icon and name when the web app is installed to the home screen.
- Notifications use neutral wording (CASE-004, RECOV-006).

### UX-003: Safe Contact Preferences
Users set preferred safe channels and times for contact. These feed the safety screening in WITNESS-004 and WITNESS-005.

### UX-004: First-Use Safety Check
A short first-use screen asks "Is it safe to use this device?" with guidance for shared devices, private browsing, and signing out other sessions.

---

# 7. SECURITY, PRIVACY, AND SAFEGUARDING

Security is a core product requirement, not an optional technical enhancement.

## 7.1 Identity Protection

- Separate reporter identity from victim identity.
- Enforce confidential reporting permissions.
- Protect anonymous reporting.
- Prevent unauthorized identity disclosure.
- Record sensitive access where appropriate.

## 7.2 Location Privacy

- No continuous tracking of all community members.
- Location sharing must be purpose-limited.
- Community alerts receive coarse location only.
- Precise location is restricted to authorized assigned responders.
- Location updates must have timestamps.
- Location sharing must end when no longer necessary.

## 7.3 Authorization

- Enforce authorization server-side.
- Maintain role and staff scope restrictions.
- Restrict evidence downloads.
- Restrict case details.
- Restrict responder dispatch information.
- Revoke access when verification is suspended or revoked.

## 7.4 Abuse Prevention

Implement:

- Rate limits.
- Duplicate submission prevention.
- Abuse monitoring.
- Input validation.
- File validation.
- Audit logging.
- Suspicious activity review.
- Appropriate suspension and appeal processes.

## 7.5 Human Oversight

Sensitive decisions must not be made solely by automated systems.

Human review is required for:

- Victim notification safety screening.
- Case investigation decisions.
- Responder verification.
- Sensitive escalation decisions.
- Interpretation of aggregate warning signals.

## 7.6 Child and Vulnerable User Safeguarding

Where minors or vulnerable users may be involved:

- Apply appropriate safeguarding procedures.
- Avoid exposing personal information.
- Restrict unsafe communication.
- Use appropriate authorized support channels.
- Avoid automatically notifying potentially unsafe family members.
- Escalate imminent danger through appropriate safety procedures.

## 7.7 Legal and Regulatory Compliance Baseline

This section is a planning baseline, not legal advice. Qualified legal counsel must review it before any real-world deployment.

| Regulation | Why it matters | Product implication |
| ---------- | -------------- | ------------------- |
| UU No. 27 Tahun 2022 on Personal Data Protection (UU PDP) | The platform processes specific personal data (children's data, health-related data) and, by policy, precise location | Documented lawful basis per processing purpose; data protection impact assessment before launch; appoint a data protection officer where required; support data subject rights (access, correction, deletion, withdrawal of consent); notify breaches within 3 x 24 hours; define retention (7.8) |
| UU No. 35 Tahun 2014 amending UU No. 23 Tahun 2002 on Child Protection | Many cases will involve minors | Safeguarding procedures (7.6); escalation rules (7.9); no exposure of child identity |
| UU No. 12 Tahun 2022 on Sexual Violence Crimes (UU TPKS) | Reports may involve sexual violence | Victim-centred handling, confidentiality of victim identity, careful evidence handling, referral to appropriate protection services |
| Permendikbudristek No. 46 Tahun 2023 on prevention and handling of violence in education units (and the equivalent university regulation) | Institutions deploying the platform have their own obligations and bodies (TPPK in schools, Satgas PPKPT in universities) | Allow institution-scoped deployment; define hand-off to those bodies; do not replace their formal processes |
| UU ITE (UU No. 11 Tahun 2008 as amended) and electronic system operator (PSE) rules | The platform is an electronic system hosting user content | Registration as required; terms of service; content moderation; takedown process; cooperation protocol for lawful requests |

**Children's data and consent.** The PDP Law generally expects guardian involvement when processing children's data. In safeguarding situations, informing a guardian may endanger the child (see 7.6). Counsel must determine the lawful basis for safeguarding processing (for example vital interests or legal obligation) and the rules for handling minors' accounts before launch.

**Required compliance artifacts before pilot:** data protection impact assessment, record of processing activities, privacy notice in Bahasa Indonesia and English, terms of service, responder terms (7.10), data processing agreements with all vendors (hosting, maps, notifications), and a breach response plan.

## 7.8 Data Retention and Deletion

Values below are proposals pending legal review. Legal holds override deletion where a case is under formal investigation.

| Data | Retention | Notes |
| ---- | --------- | ----- |
| Closed case records | 5 years after closure, then deleted or irreversibly anonymized | Case data about other people cannot be erased on one person's request while a legitimate retention basis exists |
| Evidence files | While the case is open plus 2 years after closure, unless legal hold | Secure deletion including backups on rotation |
| Precise SOS location history | Deleted 7 days after session end (unless legal hold) | Coarse session metadata kept 12 months for service evaluation |
| SOS session records (no precise location) | 12 months | Needed for audit and quality review |
| Audit logs | At least 2 years, tamper-evident | Contain no sensitive content, only references |
| Recovery journal and check-ins | Until the user deletes them | Erased within 30 days of account deletion; export available (RECOV-003) |
| Responder ID images | Deleted immediately after verification | Keep only the verification outcome and date |
| Responder verification records | While active, plus 1 year after revocation or resignation | |
| Account data | Until deletion request, with a 30-day grace period | |
| Notification logs | 90 days | |
| Evidence integrity records (hashes, access logs) | At least 2 years, and at least as long as the related evidence | Contain no evidence content |
| Messaging channel logs (WhatsApp and SMS) | 90 days at the provider and on the platform | Content moves into the case record; the phone number stays with the case only as long as follow-up needs it |
| Peer support conversation logs | 90 days | Readable only on escalation, complaint, or safeguarding trigger by authorized safeguarding staff; users are told in advance |
| Take-down helper drafts | Not stored unless the user saves them | |
| Public transparency reports | Permanent | Aggregate only |
| Aggregate statistics | May be kept indefinitely | Only above the minimum aggregation threshold, no re-identification possible |

Deletion requests are processed within 30 days, confirmed to the user, and logged without storing the deleted content.

## 7.9 Mandatory Escalation and Reporting to Authorities

Platform policy, to be confirmed against legal duties by counsel:

- Escalation to appropriate authorities or protection services (for example the police women and children unit, regional women and child protection technical units such as UPTD PPA, education-unit bodies) is required when a report indicates imminent danger, sexual violence, serious physical harm, or a child at serious risk.
- Escalation decisions are made or approved by a designated human handler, recorded with rationale, and reviewed by a supervisor.
- Escalation may proceed even when the victim cannot yet be contacted (WITNESS-005) and even for anonymous reports.
- The minimum necessary information is shared. The reporter's identity is shared only when the law requires it and the reporter has been informed where safe to do so.
- Journals and Recovery Journey data are never part of escalation. A user who expresses risk through "I need help now" is shown crisis resources and is never reported automatically.
- Terms of service explain these limits to users in plain language before they submit a report.
- Peer support escalations (COMM-010), messaging-channel contacts that indicate imminent danger, and files suspected to contain sexual imagery of a minor follow the same escalation path.

## 7.10 Responder Liability and Terms

- Responders are volunteers acting in good faith. They are not employees, agents, or officers of GUARDIAN, and are not law enforcement.
- Responders must accept responder terms that state: no confrontation, no use of force, no entering private property, no recording of victims, immediate call to emergency services when danger is present, and withdrawal from any situation they feel is unsafe.
- Terms of service and responder terms state that GUARDIAN does not guarantee response and does not replace emergency services.
- Before pilot, the organization must obtain legal advice on liability allocation and evaluate accident or liability insurance for responders and for the operating organization.
- Responder incidents (injury, complaint, misconduct) are logged, reviewed by supervisors, and may lead to suspension (COMM-007).

## 7.11 Threat Model

| Threat | Scenario | Mitigation |
| ------ | -------- | ---------- |
| Perpetrator becomes a responder | Seeks victim location by applying to be a responder | Verification procedure with screening and two-person approval (COMM-003); no location access without active assignment; probation; audit of every precise-location view |
| False report to track or harass | Fake report or SOS to trigger contact with the victim or to harm someone's reputation | Human review before sanctions; no automatic consequences; rate limits; abuse monitoring; appeals |
| Stalking via SOS or location sharing | Abuser creates SOS sessions about the victim or reads their shared location | Location visible only to the assigned responder; session creation tied to the authenticated user; session end revokes access |
| Device or account monitoring | Abuser reads the victim's notifications, history, or phone | Discreet notification wording (CASE-004, RECOV-006); quick-exit control; no sensitive text on lock screen; session management and sign-out of other devices; safety screening before contact |
| Re-identification of anonymous reporter | Server logs, metadata, timing, or writing style reveal the reporter | WITNESS-010: no IP or fingerprint retention, metadata stripping, access code instead of account, honest anonymity warning |
| Insider misuse | Staff look up cases or reporters without a need | Role and scope-based access, access logging, periodic access review, alerts on unusual lookups, vetting (OPS-008) |
| Evidence leakage | Victim images or private evidence are shared or publicly reachable | Storage outside public directories, authorization on every download, short-lived signed URLs, watermarking where appropriate, audit |
| Alert flooding and denial of service | Automated SOS or report spam hides real emergencies | Rate limits, duplicate prevention, anomaly detection, separate queues for CRITICAL |
| Dispatch spoofing or replay | Attacker forges or replays dispatch or acceptance messages | Server-side state validation, signed and expiring tokens, idempotent transitions |
| Account takeover | Attacker gains access to a responder or staff account | Strong authentication, multi-factor authentication for staff and responders, session controls, suspicious login alerts |
| Coercion of victim | Perpetrator forces the victim to withdraw a report | Case continues independently of the reporter's withdrawal where risk warrants; handler judgment recorded |
| Peer supporter misconduct or grooming | An adult supporter builds inappropriate contact with a minor | 18+ minimum, vetting, training, moderated text-only chat, no contact exchange, report button, log review on trigger, supervision, immediate suspension (COMM-009, COMM-010) |
| Messaging channel spoofing | Attacker spoofs a number or impersonates staff | Ownership confirmation by one-time code, no case details in messages, staff messages only from the verified number, user guidance (WITNESS-013) |
| Disputed evidence authenticity | Someone claims evidence was altered | SHA-256 at receipt, tamper-evident access log, verification on access, honest limits (WITNESS-012) |
| Illegal imagery upload | Sexual imagery of a minor uploaded as evidence | Warning at upload, quarantine, restricted access, no general previews, authority protocol (WITNESS-012, 7.9) |
| Quick Exit false sense of security | User believes no trace remains | Honest warning and device history guidance (UX-001) |

Threat model review: before pilot, after major feature changes, and at least annually.

---

# 8. SYSTEM ROLES AND PERMISSIONS

| Role / Capability    | Main Responsibilities                                 |
| -------------------- | ----------------------------------------------------- |
| MEMBER               | Report, request assistance, learn, join communities, and participate |
| CASE_HANDLER         | Review and manage assigned cases                      |
| COMMUNITY_LEADER     | Manage the appointed community's activities and membership only |
| SUPER_ADMIN          | Platform-wide administration, capability verification, proposal decisions, and leader appointments |
| Prevention Volunteer | Participate in prevention activities; separately reviewed capability |
| Verified Responder   | Accept authorized emergency assignments; separately verified capability |
| Education Expert     | Submit/review educational resources; separately reviewed capability |
| Peer Supporter       | Provide moderated, non-clinical peer conversations and escalate risk |

Important architecture principles:

1. Every ordinary account is a MEMBER.
2. Responder capability is a separate verified profile.
3. Verification and availability are separate.
4. A responder may also report incidents or request help.
5. A responder's role does not eliminate their right to protection.
6. Case Handler access must remain scoped; Community Leaders have no case access.
7. No ordinary membership should require institutional affiliation.
8. Victim, Witness, and Family personas are situational and never separate roles (Section 3).
9. Precise-location access, evidence access, and identity lookups are always logged.
10. A Peer Supporter never receives case, evidence, location, or identity data, and is not a responder.

---

# 9. HIGH-LEVEL USER JOURNEYS

## 9.1 Victim Reporting Journey

1. User opens GUARDIAN.
2. User selects Witness Mode.
3. User identifies themselves as the victim.
4. User chooses open, confidential, or anonymous reporting.
5. User completes the guided report.
6. User submits the report.
7. The system confirms submission.
8. Authorized staff review the case.
9. Relevant follow-up and communication occur according to safety requirements.
10. User may access Case Transparency and voluntary Recovery Journey resources.

## 9.2 Third-Party Reporting Journey

1. A witness, family member, or concerned person opens Witness Mode.
2. The reporter identifies their relationship to the incident.
3. The reporter chooses an identity mode.
4. The reporter submits available information.
5. The report enters authorized review.
6. A case handler performs the required assessment.
7. Before contacting the victim, a safety screening is completed.
8. The victim is contacted only when the authorized safety decision permits it.
9. The report may continue to be handled even if notification is deferred.

## 9.3 Emergency Assistance Journey

1. A member encounters immediate danger.
2. The member activates SOS.
3. The system creates an emergency session.
4. Eligible nearby members receive a coarse community alert.
5. Verified available responders receive eligible dispatch requests.
6. An authorized responder accepts an assignment.
7. Relevant precise location access is granted under the applicable authorization rules.
8. Assistance is coordinated.
9. The session is resolved, cancelled, expired, or escalated.
10. Unnecessary location access is revoked.

## 9.4 Community Helper Journey

1. A member receives an eligible Community Alert.
2. The member views safe digital assistance options.
3. The member may provide relevant information or help contact emergency services.
4. If interested in physical assistance, the member may apply for responder verification.
5. The member cannot access protected victim location data until properly verified and authorized.

## 9.5 Recovery Journey

1. A user accesses Recovery Journey voluntarily.
2. The user reviews available resources.
3. The user may complete an optional check-in.
4. The user may write a private journal entry.
5. The user may review personal progress.
6. The user may access professional support referrals.
7. The user retains control according to the platform's privacy and data policies.

## 9.6 Anonymous Reporter Follow-Up Journey

1. A person submits an anonymous report through Witness Mode.
2. The system shows the report reference and a one-time access code, with a clear warning that it cannot be recovered.
3. The reporter later enters the reference and code to check status without an account.
4. Staff may send follow-up questions through the same anonymous channel.
5. The reporter may respond or stop at any time.
6. No IP address, device fingerprint, or account link is stored with the report.

## 9.7 Responder Onboarding Journey

1. A member applies for responder verification.
2. Staff verify identity, run screening, and check references.
3. The applicant completes the Safe Responder training path.
4. The applicant accepts the code of conduct and responder terms.
5. The applicant completes an interview or orientation.
6. Two authorized staff approve the application.
7. The responder starts a probation period as backup only.
8. The responder sets availability, which expires automatically.
9. The responder is re-verified every 12 months.

## 9.8 Messaging Channel Report Journey

1. A person messages the official WhatsApp or SMS number.
2. The system replies with a neutral message and three options: guided chat, secure link, or emergency instructions.
3. The person is told that this channel cannot be anonymous and chooses how to continue.
4. A report is created with only the minimum details, and the person receives a report reference.
5. The system states the expected first-response time for the assigned priority.
6. Further details and evidence are added through a single-use expiring link.
7. Staff follow up through approved tools with discreet messages.

## 9.9 Peer Support Journey

1. A user chooses to talk to a peer supporter.
2. The user reads the notice on limits, confidentiality, and logging, and picks a display name.
3. A trained supporter joins a moderated text conversation.
4. The supporter listens and may suggest resources or a report.
5. If danger or abuse is indicated, the supporter uses Escalate and the on-call handler acknowledges within 5 minutes.
6. Either side may end the conversation. The user may give optional feedback.

---

# 10. TECHNICAL REQUIREMENTS

## 10.1 Existing Technology Context

The current implementation uses:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- Prisma ORM.
- SQLite for the current development environment.
- Server-side authentication and session management.
- Leaflet and OpenStreetMap for mapping.
- Server-Sent Events for supported live updates.

If implementation continues on an existing repository, the team must first inspect that repository before assuming that every dependency or implementation detail described here remains unchanged.

## 10.2 Technical Principles

- Preserve existing working APIs.
- Preserve database integrity.
- Preserve server-side authorization.
- Preserve authentication and session controls.
- Preserve SOS state transitions.
- Preserve evidence storage security.
- Preserve audit logging.
- Preserve location privacy.
- Preserve real-time notification contracts.
- Avoid unnecessary architecture rewrites. Planned, staged infrastructure migration (Section 10.5) is a deliberate change and not an unnecessary rewrite.

## 10.3 Performance

The application should:

- Load core navigation and actions quickly.
- Avoid unnecessary JavaScript.
- Optimize images and assets.
- Avoid excessive animation.
- Provide loading feedback.
- Remain usable on lower-end devices and weaker connections.

## 10.4 Reliability

The platform must:

- Represent network failures honestly.
- Avoid fake live updates.
- Handle duplicate submissions.
- Handle concurrent assignment attempts.
- Handle expired sessions.
- Handle unavailable location permission.
- Preserve important state transitions.
- Avoid implying that an emergency request guarantees physical assistance.

## 10.5 Production Readiness and Migration Path

The current stack (SQLite, single instance, Server-Sent Events) is suitable only for development and demonstration. It must not be used for a live emergency service.

| Stage | Purpose | Minimum infrastructure |
| ----- | ------- | ---------------------- |
| 0 - Demo | Competition or internal demonstration | Current stack; clearly labeled demo mode; no real dispatch (Section 15) |
| 1 - Pilot | Limited real users with staffed operations | Managed PostgreSQL with automated backups; HTTPS everywhere; encrypted object storage for evidence; background job queue; multi-channel notifications (10.6); centralized logging and alerting; secrets management; staging environment |
| 2 - Scale | Multiple institutions or regions | Multiple application instances; shared real-time layer for live updates; database replication and failover; load and failure testing; formal disaster recovery |

Migration requirements:

- **Primary assignment safety:** the one-primary-responder-per-session rule is enforced by the database (for example a unique constraint or transactional row lock), not only by application code.
- **Field-level encryption** for the most sensitive data (journals, reporter identity, responder ID records) with managed keys.
- **Data migration plan** with rollback, tested on staging before any pilot.
- **Verified backups:** restore tests at least quarterly.
- **Targets for pilot:** availability 99.5% monthly for core flows, recovery point objective of at most 15 minutes, recovery time objective of at most 4 hours.
- Real-time updates fall back to polling when the live connection fails, and the interface shows the connection state honestly.

## 10.6 Notification Delivery Strategy

Web notifications are best-effort. Browsers may delay or drop them, and on iOS web push works only after the web app is installed to the home screen on supported versions. The product must therefore not rely on a single channel for emergencies.

| Channel | Use | Limitation |
| ------- | --- | ---------- |
| In-app live updates | Active sessions while the app is open | Only works in the foreground |
| Web push | Primary alert to eligible responders and members who opted in | Best-effort; platform restrictions; user must grant permission |
| SMS or messaging app (for verified responders who opt in) | Fallback when push is not acknowledged within the configured window | Cost, carrier delay, privacy of message content |
| Email | Non-urgent updates only | Never used for emergency dispatch |
| Inbound messaging (WhatsApp or SMS) | Report intake only (WITNESS-013) | Not a dispatch channel; third-party provider; no anonymity |

Rules:

- Responders are told during onboarding which channels are required, and must complete a test notification before becoming ACTIVE.
- Notification content is discreet: no names, no case details, no precise location. Details are visible only after authentication.
- Delivery state (SENT, DELIVERED, ACKNOWLEDGED) is tracked per channel and per recipient (PULSE-011).
- Community Alert recipients are told that alerts are best-effort and not a guaranteed service.
- Because web alerts can fail, the SOS screen always provides direct emergency-number calling (PULSE-010).

---

# 11. NON-FUNCTIONAL REQUIREMENTS

| Category        | Requirement                                                |
| --------------- | ---------------------------------------------------------- |
| Security        | Server-side authorization and protected sensitive data     |
| Privacy         | Purpose-limited identity and location access               |
| Accessibility   | WCAG 2.2 AA targets where applicable                       |
| Responsiveness  | Desktop, tablet, and mobile                                |
| Performance     | Efficient rendering and optimized assets                   |
| Reliability     | Accurate error and unavailable states                      |
| Maintainability | Reusable components and centralized design tokens          |
| Scalability     | Architecture should support future migration beyond SQLite |
| Localization    | Indonesian and English                                     |
| Auditability    | Sensitive operations should be traceable                   |
| Usability       | Clear workflows and understandable language                |
| Availability    | 99.5% monthly availability for core flows in pilot (10.5) |
| Recoverability  | Recovery point objective at most 15 minutes; recovery time objective at most 4 hours in pilot |
| Compliance      | Legal baseline (7.7) and retention rules (7.8) implemented before pilot |
| Operations      | Coverage model and service levels (5.9) defined, staffed, and honestly displayed |

---

# 12. MVP PRIORITIZATION

The eight features represent the complete product vision. They should not all be treated as equally complex implementation requirements for the first release.

## P0 — Critical

- Unified membership.
- Authentication and authorization.
- GUARDIAN Pulse core workflow.
- Witness Mode core workflow.
- Reporter identity protection.
- Third-party reporting.
- Victim notification safety screening.
- Verified responder authorization.
- Core case management.
- Responsive interface.
- Essential audit and security controls.
- Emergency fallback guidance and honest out-of-hours behavior (PULSE-010, OPS-001, OPS-004).
- Case triage priorities and service levels (OPS-002).
- Reliable multi-channel notification delivery with honest status (PULSE-011, 10.6).
- Responder verification procedure (COMM-003).
- Anonymous reporter protection and access code (WITNESS-010, CASE-007).
- Legal baseline, retention rules, and threat model mitigations for P0 features (7.7-7.11).

## P1 — Important

- Safe Zone.
- Case Transparency.
- Community Network.
- GUARDIAN Academy.
- Recovery Journey.
- Aggregate Early Warning.
- Localization.
- Improved notifications.
- Enhanced interaction design.
- Production-grade database and infrastructure for the pilot (10.5).
- Runbooks, drills, and incident response plan (OPS-006, OPS-007).
- Quick Exit and discreet-use controls (UX-001 to UX-004).
- Evidence integrity and chain of custody (WITNESS-012).
- Alternative reporting channels via WhatsApp and SMS (WITNESS-013).
- Take-down assistance (RECOV-008).

## P2 — Future Enhancements

- Native Android application.
- Validated hardware SOS trigger.
- Native mobile background location support.
- Expanded trusted contact integrations.
- External emergency-service integrations.
- Advanced aggregate trend analysis.
- Additional verified facility integrations.
- Moderated peer support (COMM-009, COMM-010, ACAD-008), launched only with supervision capacity.
- Annual public transparency report (WARN-010).
- Trusted external timestamping of evidence hashes.
- Larger-scale infrastructure and multi-instance deployment.

Prioritization may change based on competition requirements, available implementation time, and validation results.

---

# 13. SUCCESS METRICS

GUARDIAN should be evaluated using meaningful product and safety metrics.

## Reporting

- Successful report submission rate.
- Reporting workflow completion rate.
- Form abandonment rate.
- Report validation failure rate.

## Emergency Assistance

- SOS activation success rate.
- Alert delivery success rate.
- Responder acceptance rate.
- Time to first verified responder acceptance.
- Percentage of sessions with accurate location status.
- Percentage of sessions correctly resolved or escalated.

Do not use raw alert volume as a success metric by itself.

## Community

- Verified responder participation.
- Training completion.
- Prevention activity participation.
- Community assistance contribution.

## Education

- Learning path completion.
- Quiz completion.
- Knowledge improvement where valid assessment exists.

## Recovery

- Voluntary resource engagement.
- User-reported usefulness where feedback is voluntarily provided.
- Availability and usability of support resources.

Do not optimize recovery engagement in a way that pressures victims to disclose personal information.

## Privacy and Safety

- Unauthorized access incidents.
- Sensitive data exposure incidents.
- Safety screening completion.
- Correct handling of deferred victim notifications.
- Location disclosure policy violations.

Safety and privacy failures must be treated as critical product defects.

## 13.1 Target Metrics

Targets are initial pilot values and will be recalibrated with real data. Items marked "zero tolerance" are absolute requirements, not targets.

| Area | Metric | Target |
| ---- | ------ | ------ |
| Reporting | Successful report submission rate (started and valid) | At least 99% |
| Reporting | Report form completion rate | At least 75% of started reports |
| Reporting | Share of reports given a confirmation and reference | 100% |
| Emergency | SOS activation to session CREATED | 95th percentile within 3 seconds on a normal connection |
| Emergency | Fallback guidance displayed after activation | Within 1 second, 100% of sessions |
| Emergency | Alert delivery (at least one channel DELIVERED) to eligible responders | At least 95% within 30 seconds |
| Emergency | Time to first verified responder acceptance | Median 3 minutes or less in areas with active responders; honestly reported where none exist |
| Emergency | Sessions with accurate location status (live vs. last known vs. unavailable) | 100% (zero tolerance for stale coordinates shown as live) |
| Emergency | Sessions correctly resolved or escalated (not left open) | At least 95% |
| Emergency | UNANSWERED sessions with on-call acknowledgement within 5 minutes | At least 95% |
| Case handling | First acknowledgement within the OPS-002 target | At least 95% per priority |
| Case handling | Safety screening completed before any victim contact | 100% (zero tolerance) |
| Case handling | Open cases with an update at least every 7 days | At least 95% |
| Community | Verified responders who completed the Safe Responder path before activation | 100% |
| Community | Responder re-verification completed on time | At least 95% |
| Education | Learning path completion among enrolled members | At least 40% |
| Education | Modules reviewed within the last 12 months | 100% |
| Recovery | Voluntary usefulness rating (when provided) | Average 4 out of 5 or higher |
| Recovery | Availability of support resources | At least 99.5% |
| Recovery | Engagement targets | None, by design, to avoid pressure on victims |
| Privacy and safety | Unauthorized access to sensitive data | 0 incidents (zero tolerance) |
| Privacy and safety | Precise location disclosed outside policy | 0 incidents (zero tolerance) |
| Privacy and safety | Breaches notified within legal time limits | 100% |
| Platform | Core flow availability | At least 99.5% monthly in pilot |
| Discreet use | Quick Exit completes navigation away | Within 1 second, 100% of attempts on supported browsers |
| Evidence | Evidence files with a recorded hash and logged access | 100% (zero tolerance for unlogged access) |
| Evidence | Integrity checks that detect a deliberately altered test file | 100% |
| Channels | Messaging-channel reports acknowledged within the OPS-002 target | At least 95% |
| Take-down | Platform guides verified within the last 6 months | 100% |
| Peer support | Escalations acknowledged by the on-call handler within 5 minutes | At least 95% |
| Peer support | Active supporters who completed training and supervision sessions | 100% |
| Transparency | Annual transparency report published on schedule | Once per year |

## 13.2 Measurement Notes

- Each metric has a named owner, a data source, and a review cadence (monthly in pilot).
- Metrics about individuals are never published. Reporting uses aggregates above the minimum threshold in WARN-002.
- Targets are reviewed whenever staffing, coverage hours, or deployment scope change.

---

# 14. RISKS AND MITIGATIONS

| Risk                                | Mitigation                                         |
| ----------------------------------- | -------------------------------------------------- |
| False or malicious reports          | Review workflow, validation, audit, abuse controls |
| Retaliation against victims         | Safety screening before notification               |
| Unauthorized location exposure      | Role-based and assignment-based access             |
| Unverified responders               | Verification and suspension controls               |
| Uncoordinated physical intervention | Primary responder and assignment coordination      |
| Low responder availability          | Bounded dispatch expansion and honest fallback     |
| Stale facility information          | Verification dates and source information          |
| Incorrect warning signals           | Aggregation thresholds and human review            |
| Emotional harm from UI              | Supportive language and warm design                |
| Overreliance on automation          | Human oversight for sensitive decisions            |
| Infrastructure limitations          | Honest deployment constraints and staged scaling   |
| Web push is unreliable for emergencies | Multi-channel delivery, acknowledgement tracking, always-available emergency number calling (10.6, PULSE-010, PULSE-011) |
| Perpetrator becomes a responder | Verification procedure with two-person approval, probation, location access only on assignment (COMM-003, 7.11) |
| No human available out of hours | Coverage tiers, on-call for CRITICAL, honest UI messaging (OPS-001, OPS-004) |
| Case backlog and missed service levels | Priorities, SLA clocks, supervisor escalation, workload dashboard (OPS-002, OPS-003) |
| Legal non-compliance | Legal baseline, DPIA, counsel review before pilot (7.7) |
| Responder injury or liability | Responder terms, no-confrontation rules, insurance review, welfare check-ins (7.10, COMM-006) |
| Data breach of sensitive data | Field-level encryption, access logging, minimized retention, incident response (7.8, 10.5, OPS-007) |
| Re-identification of anonymous reporters | No IP or fingerprint retention, metadata stripping, honest anonymity warning (WITNESS-010) |
| Users believe the platform guarantees help | Honest status wording, disclaimers, always-visible emergency numbers (PULSE-010, 10.4) |
| Peer support harms a vulnerable user | Training, supervision, moderation, escalation, honest scope, launch only with capacity (COMM-009, COMM-010) |
| Messaging channel leaks sensitive data | Data minimization, no anonymity promise, provider agreements, short retention (WITNESS-013) |
| Evidence is challenged or mishandled | Hashing, tamper-evident logs, honest limits, quarantine of illegal imagery (WITNESS-012) |
| Quick Exit creates false confidence | Honest warnings and guidance (UX-001) |
| Transparency report exposes individuals | Thresholds, banding, multi-party review before publication (WARN-010) |

---

# 15. ACCEPTANCE AND RELEASE CRITERIA

## 15.1 Product Acceptance for Demonstration

The product may be considered ready for its intended demonstration when:

1. All critical P0 workflows function.
2. User roles and permissions are enforced.
3. SOS and HELP workflows can be demonstrated safely.
4. Community alert and responder dispatch permissions are correct.
5. Third-party reporting works without victim consent.
6. Victim notification requires safety screening.
7. Confidential and anonymous reporting are correctly distinguished.
8. Sensitive evidence is protected.
9. Case progress is visible only to authorized users.
10. Major product pages have a consistent design system.
11. The interface works across supported viewport sizes.
12. Remaining limitations are documented.
13. Demo data and test notifications cannot accidentally trigger real-world emergency responses.
14. Emergency fallback guidance, triage priorities, and the coverage model (Section 5.9) can be demonstrated and are displayed honestly.
15. Anonymous reporting and access-code follow-up work as described (WITNESS-010, CASE-007).
16. Responder verification follows COMM-003 and no unverified user can see dispatch data.
17. Mitigations for P0 threats in Section 7.11 are verified.

Passing a production build alone does not prove that the platform is safe for real-world emergency deployment.

## 15.2 Engineering Release Gates

Every release must also meet these technical gates:

- TypeScript checks pass.
- Existing and new automated tests pass.
- Production build succeeds.
- Authorization tests cover every role and sensitive endpoint, including attempts to access other users' reports, evidence, locations, and cases (insecure direct object reference tests).
- A concurrency test shows two responders cannot both become primary for one session.
- State transition tests confirm invalid SOS transitions are rejected server-side.
- Accessibility checks against WCAG 2.2 AA pass on core flows.
- Dependency and secret scanning show no known critical issues.
- A migration and rollback test passes on staging for any database change.
- An evidence integrity test confirms a modified file is detected and every access is logged.
- A Quick Exit test confirms the Back button does not return to a sensitive page, and that an active SOS session keeps running under Hide screen.
- A messaging channel test covers spoofed senders, rate limits, and absence of case details in outbound messages.

## 15.3 Pilot and Real-World Deployment Criteria

The platform must not operate as a live emergency or protection service until all of these are met:

1. Legal review completed and compliance artifacts in Section 7.7 are in place.
2. Data protection impact assessment completed and accepted.
3. Production-grade infrastructure in place (Stage 1 in 10.5).
4. Staffed coverage model operating as defined in OPS-001, or the interface states the limits honestly.
5. Case handlers and responders vetted and trained (OPS-008, COMM-003).
6. Emergency and support numbers verified (OPS-005).
7. Independent security testing completed and critical findings fixed.
8. Incident response plan and drills completed (OPS-006, OPS-007).
9. Responder terms, insurance, and liability review completed (7.10).
10. Pilot scope, location, and institutions agreed in writing with participating organizations.

---

# 16. DEVELOPMENT ROADMAP

## Phase 1 — Product Foundation

- Confirm product scope.
- Confirm role and permission model.
- Finalize core user journeys.
- Review existing architecture.
- Establish design system.
- Complete the legal and compliance baseline review and data protection impact assessment (7.7).
- Define the operational coverage model and service levels (5.9).
- Run a threat modeling session and record decisions (7.11).

## Phase 2 — Core Protection

- Complete GUARDIAN Pulse.
- Complete Witness Mode.
- Complete third-party reporting.
- Implement safety screening.
- Validate responder authorization.
- Implement the responder verification procedure (COMM-003).
- Implement multi-channel notification delivery (10.6).
- Implement Quick Exit and discreet-use controls (UX-001 to UX-004).
- Migrate to a production-grade database before any pilot (10.5).

## Phase 3 — Community and Transparency

- Improve Case Transparency.
- Develop Community Network.
- Implement Safe Zone.
- Improve case workflows.
- Implement evidence integrity and chain of custody (WITNESS-012).
- Implement WhatsApp and SMS reporting channels (WITNESS-013).

## Phase 4 — Prevention and Recovery

- Develop GUARDIAN Academy.
- Implement Early Warning.
- Develop Recovery Journey.
- Implement take-down assistance (RECOV-008).
- Pilot moderated peer support once supervision capacity exists (COMM-009, COMM-010).
- Publish the first transparency report after the pilot (WARN-010).

## Phase 5 — Complete UX Transformation

- Complete all page redesigns.
- Improve responsive layouts.
- Implement interactions and animation.
- Complete localization.
- Conduct accessibility review.

## Phase 6 — Validation and Competition Preparation

- Functional testing.
- Security testing.
- Role-based testing.
- Responsive testing.
- Demo preparation.
- Documentation.
- Public repository preparation.
- Pilot readiness review against Section 15.3.

---

# 17. FINAL PRODUCT STATEMENT

GUARDIAN is built around a simple but important belief:

**Safety should be a shared responsibility, and no one should have to face bullying alone.**

The platform connects people who need help with people who can help, gives communities the knowledge to prevent harmful behavior, provides structured reporting and response coordination, and supports victims beyond the initial incident.

GUARDIAN does not replace emergency services, professional support, or formal investigations.

Instead, it aims to make community protection more accessible, coordinated, transparent, and human-centered.

**GUARDIAN — You Are Not Alone.**

---

# APPENDIX A - USER STORIES

| ID | As a | I want to | So that | Related requirements |
| -- | ---- | --------- | ------- | -------------------- |
| US-01 | Member in danger | activate SOS with one clear action | I can ask for help quickly | PULSE-001 |
| US-02 | Member in danger | see the emergency number and guidance immediately | I can call for help even if the app fails | PULSE-010 |
| US-03 | Member in danger | share live location only during my session | my location is not tracked otherwise | PULSE-002 |
| US-04 | Nearby member | receive a coarse alert with safe actions | I can help without risking myself or exposing the victim | PULSE-003, PULSE-006 |
| US-05 | Verified responder | accept or decline assignments | I only take requests I can safely handle | PULSE-004, PULSE-007 |
| US-06 | Verified responder | get de-escalation-only instructions and a way to call for help | I stay safe while assisting | COMM-006 |
| US-07 | Victim | report an incident openly, confidentially, or anonymously | I choose how much I disclose | WITNESS-002 |
| US-08 | Witness or family member | report without the victim's consent | harmful situations can be reviewed even when the victim cannot speak up | WITNESS-003 |
| US-09 | Anonymous reporter | check progress with an access code | I can follow up without an account | CASE-007, WITNESS-010 |
| US-10 | Victim | not be contacted until it is safe | the report does not put me at risk | WITNESS-004, WITNESS-005 |
| US-11 | Reporter | know when to expect a first response | I understand what happens next | WITNESS-009, OPS-002 |
| US-12 | Case handler | see a prioritized queue with service-level clocks | I handle the most urgent cases first | OPS-002, OPS-003 |
| US-13 | On-call handler | be alerted when an SOS is unanswered | a person can step in when no responder accepts | OPS-004 |
| US-14 | Supervisor | be notified of service-level breaches | cases do not stall unnoticed | OPS-003 |
| US-15 | Institution administrator | view aggregate trends with explained flags | I can plan prevention without exposing individuals | WARN-001 to WARN-009 |
| US-16 | Member | find verified support locations with their verification dates | I can reach real help | ZONE-001 to ZONE-003 |
| US-17 | Victim | keep a private journal that nobody else can read | I can reflect safely | RECOV-002 |
| US-18 | Victim | reach crisis support in one action without alerting staff | I can get help on my terms | RECOV-004 |
| US-19 | Member | learn safe ways to intervene | I can help without making things worse | ACAD-001, ACAD-005 |
| US-20 | Responder applicant | follow a clear verification and training path | I understand what is required to help physically | COMM-003, ACAD-004 |
| US-21 | Super administrator | suspend a responder immediately | risk to victims is removed at once | COMM-007 |
| US-22 | Reporter or victim | request a review of a closed case | I can challenge a decision | CASE-006 |
| US-23 | Any user | request deletion of my data | I control my information | 7.8, RECOV-003 |
| US-24 | Any user | read notifications that reveal nothing sensitive | nobody around me learns about my situation | CASE-004, RECOV-006, 10.6 |
| US-25 | Victim on a shared device | leave the app instantly | nobody sees what I was reading | UX-001 |
| US-26 | Victim | use a neutral app name and neutral notifications | people around me do not learn about my situation | UX-002 |
| US-27 | Victim of cyberbullying | have my evidence hashed and timestamped on upload | it can be shown to be unchanged | WITNESS-012 |
| US-28 | Case handler | verify evidence and export a package for authorities | official bodies can rely on a clear record | WITNESS-012 |
| US-29 | Victim of online abuse | get a guide and ready text to report content to a platform | I can ask for removal without figuring it out alone | RECOV-008 |
| US-30 | Person without reliable web access | report through WhatsApp or SMS | I can ask for help in the app I already use | WITNESS-013 |
| US-31 | Person who needs someone to talk to | text with a trained peer supporter | I feel heard before deciding what to do | COMM-010 |
| US-32 | Peer supporter | escalate danger to an on-call handler | a person with authority acts when someone may be at risk | COMM-010, OPS-001 |
| US-33 | Community member or institution | read an annual transparency report | I can see how the platform performs and where it falls short | WARN-010 |

---

# APPENDIX B - REQUIREMENT TRACEABILITY

| Feature | Requirement IDs | Priority | Key metrics (13.1) | Primary verification |
| ------- | --------------- | -------- | ------------------ | -------------------- |
| GUARDIAN Pulse | PULSE-001 to PULSE-011 | P0 | Activation time, alert delivery, first acceptance, location accuracy, resolution rate | State transition tests, concurrency test, notification delivery test, location policy review |
| Witness Mode | WITNESS-001 to WITNESS-013 | P0 (001-011), P1 (012-013) | Submission rate, completion rate, screening completion | Role-based tests, anonymity review, evidence authorization tests |
| Operations | OPS-001 to OPS-008 | P0 | First-response times, SLA adherence, UNANSWERED acknowledgement | Drills, queue audit, staffing review |
| Community Network | COMM-001 to COMM-011 | P0 (verification), P1 (rest), P2 (peer support) | Training completion, re-verification, access policy violations | Verification audit, access tests |
| Case Transparency | CASE-001 to CASE-008 | P1 | Update cadence, status accuracy | Visibility tests, notification content review |
| Safe Zone | ZONE-001 to ZONE-006 | P1 | Verified-record freshness | Data audit, UI review |
| GUARDIAN Academy | ACAD-001 to ACAD-010 | P1 (001-007, 009-010), P2 (008) | Read/watch completion, review currency | Content review, progress accuracy and authorization tests |
| Recovery Journey | RECOV-001 to RECOV-008 | P1 | Usefulness rating, resource availability | Encryption and access review, deletion test |
| Early Warning | WARN-001 to WARN-010 | P1 (001-009), P2 (010) | Flag review disposition | Threshold tests, re-identification review |
| Security and legal | Sections 7.1 to 7.11 | P0 | Zero tolerance privacy metrics | Threat model verification, legal review, penetration test |
| Infrastructure | Sections 10.4 to 10.6 | P0 (pilot gate) | Availability, recovery | Staging migration test, restore test |
| Discreet Use | UX-001 to UX-004 | P1 | Quick Exit time | Browser tests, SOS Hide screen test, copy review |
