export interface SupportGuide {
  id: string;
  title: string;
  subtitle: string;
  urgency: "IMMEDIATE" | "GUIDANCE" | "PREP";
  steps: string[];
  avoid: string[];
}

export const SUPPORT_GUIDES: SupportGuide[] = [
  {
    id: "physical",
    title: "When Experiencing Physical Bullying or Threat",
    subtitle: "Prioritize immediate bodily safety over confrontation or evidence gathering.",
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
    subtitle: "Repeated insults, humiliation, or social exclusion wear down confidence—document patterns safely.",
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
    subtitle: "Contain digital exposure quickly while preserving factual records.",
    urgency: "GUIDANCE",
    steps: [
      "Capture full screenshots showing usernames, dates, and context before blocking or muting accounts.",
      "Tighten privacy controls on messaging apps, social feeds, and shared class/project folders.",
      "Enable two-factor authentication if anyone attempts account harassment or impersonation.",
      "Report severe threats, non-consensual sharing, or stalking to platform moderators, institutional handlers, and SAPA 129 / police.",
    ],
    avoid: [
      "Do not reply repeatedly to provocative messages or share personal home details publicly.",
      "Do not store sensitive screenshots on shared public computers without logging out and clearing temporary downloads.",
    ],
  },
  {
    id: "bystander",
    title: "How Witnesses Can Help Safely",
    subtitle: "Active, low-risk intervention disrupts bullying without putting witnesses in harm's way.",
    urgency: "GUIDANCE",
    steps: [
      "Distract safely: interrupt the situation with an everyday question or invite the targeted person to walk away with you.",
      "Check in privately with the person afterward: let them know what happened was not okay and offer to accompany them to help.",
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
    subtitle: "Factual, chronological notes help authorized responders and staff review incidents fairly.",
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
    subtitle: "Know when institutional support stops and official emergency intervention begins.",
    urgency: "IMMEDIATE",
    steps: [
      "Contact a trusted parent, guardian, advisor, or peer supporter as soon as you feel pressured or unsafe.",
      "Contact emergency authorities (112 / 110 / 118 / SAPA 129) immediately whenever there is a weapon, physical assault, abduction risk, self-harm crisis, or credible threat of violence.",
      "Use GUARDIAN confidential reporting for structured institutional follow-up, never as a substitute for emergency dispatch.",
    ],
    avoid: [
      "Do not wait for an online report status update if someone faces imminent danger right now.",
    ],
  },
];

export interface LearningPath {
  slug: string;
  title: string;
  audience: string;
  summary: string;
  scenarios: {
    id: string;
    title: string;
    situation: string;
    options: {
      id: string;
      label: string;
      isRecommended: boolean;
      feedback: string;
    }[];
  }[];
}

export const LEARNING_PATHS: LearningPath[] = [
  {
    slug: "experiencing",
    title: "Navigating Safety & Support",
    audience: "People Experiencing Bullying",
    summary: "Distinguish isolated friction from repeated patterns, protect privacy, and escalate safely.",
    scenarios: [
      {
        id: "exp-1",
        title: "Repeated Exclusion & Mockery in Study Group",
        situation:
          "Over three consecutive weeks, two senior peers mock your appearance in group chats and quietly remove your work from shared slides before submission.",
        options: [
          {
            id: "a",
            label: "Save dated screenshots privately, distinguish this repeated pattern from a one-off disagreement, and consult a trusted advisor or submit a confidential report.",
            isRecommended: true,
            feedback:
              "Strong choice. Repeated intimidation combined with power imbalance fits bullying criteria—preserving dated context and seeking confidential support protects your standing without public confrontation.",
          },
          {
            id: "b",
            label: "Post screenshots publicly naming the individuals on campus social media.",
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
            label: "Stay inside the staffed building lobby, trigger GUARDIAN HELP ALERT / SOS NOW if needed, and contact campus security or 110/112.",
            isRecommended: true,
            feedback:
              "Correct. Immediate safety comes first: remain in a visible, staffed space and contact official security alongside community assistance.",
          },
          {
            id: "b",
            label: "Walk alone to the dark parking lot to prove you are not intimidated.",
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
    summary: "Use low-risk de-escalation (Distract, Check-In, Document, Escalate) without escalating violence.",
    scenarios: [
      {
        id: "wit-1",
        title: "Hallway Intimidation Witnessed Between Classes",
        situation:
          "You notice a student pinned verbally against lockers by three peers while passersby look away.",
        options: [
          {
            id: "a",
            label: "Approach calmly with a neutral distraction ('Excuse me, Prof asked for you in room 204'), escort them away safely, and alert nearby staff.",
            isRecommended: true,
            feedback:
              "Effective de-escalation! Creating an exit without shouting or physically confronting the group breaks the intimidation safely.",
          },
          {
            id: "b",
            label: "Start shouting threats at the group or film it for social media.",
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
    summary: "Spot early warning signs and partner constructively without shaming or rash escalation.",
    scenarios: [
      {
        id: "par-1",
        title: "Sudden Withdrawal & Fear of Attending Class",
        situation:
          "A student suddenly avoids group activities, sleeps poorly, and refuses to open messaging apps without explaining why.",
        options: [
          {
            id: "a",
            label: "Listen calmly without blame ('I am on your side—take your time'), check safety first, and plan together before contacting counselors/staff.",
            isRecommended: true,
            feedback:
              "Supportive listening lowers shame so young people share critical safety context rather than hiding incidents.",
          },
          {
            id: "b",
            label: "Confiscate their phone immediately and tell them to 'toughen up'.",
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
    summary: "Separate interpersonal conflict from repeated bullying, uphold confidentiality, and protect fairness for all parties.",
    scenarios: [
      {
        id: "edu-1",
        title: "Received Report Naming a Student Leader",
        situation:
          "A confidential report alleges repeated psychological intimidation by a well-known student organizer.",
        options: [
          {
            id: "a",
            label: "Record intake neutrally without assuming guilt, assign a scoped Case Handler, assess immediate safety/accommodations, and log every action.",
            isRecommended: true,
            feedback:
              "Fair process protects both the reporter's safety and the respondent's right to objective review before conclusions are drawn.",
          },
          {
            id: "b",
            label: "Announce the accusation publicly to the cohort to warn others immediately.",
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
    summary: "Keep online spaces civil and understand responder safety boundaries.",
    scenarios: [
      {
        id: "com-1",
        title: "Receiving a Nearby HELP ALERT as a Verified Responder",
        situation:
          "You receive a verified HELP ALERT 400m away near a library exit while a user feels followed.",
        options: [
          {
            id: "a",
            label: "Accept only if safe, alert campus/building security to meet at the public lobby, and help the user reach a safe public space without confronting anyone.",
            isRecommended: true,
            feedback:
              "Exact adherence to GUARDIAN responder protocol: never pursue or confront; coordinate safe escort and official security.",
          },
          {
            id: "b",
            label: "Run toward the area planning to physically detain whoever looks suspicious.",
            isRecommended: false,
            feedback:
              "Vigilante confrontation violates safety rules, risks misidentification, and endangers both you and the caller.",
          },
        ],
      },
    ],
  },
];
