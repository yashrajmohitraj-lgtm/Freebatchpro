/* =====================================================================
   FreeBatchPro — Portal Batches, Subjects, Lectures, Notes & DPPs Data
   ---------------------------------------------------------------------
   Kaise add karein (bahut simple):
   - Single YouTube Video: youtubeId: "11_CHAR_ID" (ya poora youtube.com / youtu.be link)
   - Full YouTube Playlist: playlistId: "PLxxxxxxxx..." (ya poora playlist link)
   - Direct MP4 Video: videoUrl: "https://..."
   - Notes / DPP PDF: url: "https://drive.google.com/file/d/FILE_ID/view"
     (Google Drive links par Preview button seedha FreeBatchPro ke andar khulta hai!)
   ===================================================================== */
const PORTAL_CONFIG = {
  brandMain: "FreeBatch",
  brandBadge: "Pro",
  ownerShort: "MR",
  year: "2026",
  siteLogo: "", // e.g. "freebatchpro-logo.png"
  telegramUrl: "https://t.me/Freebatchpro",
  homeUrl: "index.html",
  defaultTheme: "light"
};

const PORTAL_PLATFORMS = [
  { id: "nexttoppers", name: "Next Toppers" },
  { id: "pw", name: "PW" },
  { id: "mastersahab", name: "Master Sahab" },
  { id: "missionjeet", name: "Mission Jeet" },
  { id: "allen", name: "Allen" },
  { id: "vibrant", name: "Vibrant Academy" },
  { id: "unacademy", name: "Unacademy Offline" },
  { id: "adda247", name: "Adda247" },
  { id: "selectionway", name: "Selection Way" },
  { id: "careerwill", name: "Careerwill" },
  { id: "exampur", name: "Exampur" }
];

// Helper: repetitive empty lecture/note/dpp template banana aasaan rakhta hai
const makeBoardSubjects = (prefix) => [
  {
    id: `${prefix}-maths`,
    name: "Mathematics",
    short: "M",
    color: "#0F3D91",
    lectures: [
      { id: `${prefix}-m-l1`, title: "Lecture 1 — Chapter 1 Concept & Intro", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" },
      { id: `${prefix}-m-l2`, title: "Lecture 2 — NCERT Exercise Practice", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" },
      { id: `${prefix}-m-l3`, title: "Lecture 3 — One-Shot Revision", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }
    ],
    notes: [
      { id: `${prefix}-m-n1`, title: "Chapter 1 Handwritten Notes (PDF)", meta: "PDF • Add Google Drive link", url: "" },
      { id: `${prefix}-m-n2`, title: "Formula Sheet — Quick Revision", meta: "PDF • Add Google Drive link", url: "" }
    ],
    dpps: [
      { id: `${prefix}-m-d1`, title: "DPP 01 — Basic Practice Sheet", meta: "PDF • Add Google Drive link", url: "" },
      { id: `${prefix}-m-d2`, title: "DPP 02 — Exam Level Questions", meta: "PDF • Add Google Drive link", url: "" }
    ]
  },
  {
    id: `${prefix}-sci`,
    name: "Science",
    short: "S",
    color: "#0D9488",
    lectures: [
      { id: `${prefix}-s-l1`, title: "Lecture 1 — Chapter 1 Full Explanation", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" },
      { id: `${prefix}-s-l2`, title: "Lecture 2 — Important Questions & PYQs", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }
    ],
    notes: [
      { id: `${prefix}-s-n1`, title: "Chapter 1 Detailed Notes (PDF)", meta: "PDF • Add Google Drive link", url: "" }
    ],
    dpps: [
      { id: `${prefix}-s-d1`, title: "DPP 01 — Concept Check MCQs", meta: "PDF • Add Google Drive link", url: "" }
    ]
  },
  {
    id: `${prefix}-sst`,
    name: "Social Science (SST)",
    short: "SS",
    color: "#B45309",
    lectures: [
      { id: `${prefix}-ss-l1`, title: "Lecture 1 — History / Geography One-Shot", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" },
      { id: `${prefix}-ss-l2`, title: "Lecture 2 — Civics / Economics Key Points", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }
    ],
    notes: [
      { id: `${prefix}-ss-n1`, title: "Chapter 1 Hindi/English Summary Notes", meta: "PDF • Add Google Drive link", url: "" }
    ],
    dpps: [
      { id: `${prefix}-ss-d1`, title: "DPP 01 — Short & Long Answer Practice", meta: "PDF • Add Google Drive link", url: "" }
    ]
  },
  {
    id: `${prefix}-eng`,
    name: "English",
    short: "E",
    color: "#7C3AED",
    lectures: [
      { id: `${prefix}-e-l1`, title: "Lecture 1 — Prose Chapter Explanation", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" },
      { id: `${prefix}-e-l2`, title: "Lecture 2 — Grammar & Writing Skills", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }
    ],
    notes: [
      { id: `${prefix}-e-n1`, title: "Chapter Summary & Q&A Notes", meta: "PDF • Add Google Drive link", url: "" }
    ],
    dpps: [
      { id: `${prefix}-e-d1`, title: "DPP 01 — Grammar Practice Sheet", meta: "PDF • Add Google Drive link", url: "" }
    ]
  },
  {
    id: `${prefix}-hin`,
    name: "Hindi",
    short: "H",
    color: "#DC2626",
    lectures: [
      { id: `${prefix}-h-l1`, title: "Lecture 1 — Pathya Pustak One-Shot", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" },
      { id: `${prefix}-h-l2`, title: "Lecture 2 — Vyakaran Revision", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }
    ],
    notes: [
      { id: `${prefix}-h-n1`, title: "Chapter Notes & Prashna-Uttar PDF", meta: "PDF • Add Google Drive link", url: "" }
    ],
    dpps: [
      { id: `${prefix}-h-d1`, title: "DPP 01 — Hindi Practice Sheet", meta: "PDF • Add Google Drive link", url: "" }
    ]
  }
];

const makeJeeNeetSubjects = (prefix) => [
  {
    id: `${prefix}-phy`,
    name: "Physics",
    short: "P",
    color: "#1D4ED8",
    lectures: [{ id: `${prefix}-p-l1`, title: "Lecture 1 — Mechanics / Basics One-Shot", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }],
    notes: [{ id: `${prefix}-p-n1`, title: "Physics Short Notes PDF", meta: "PDF • Add Google Drive link", url: "" }],
    dpps: [{ id: `${prefix}-p-d1`, title: "DPP 01 — Numericals Sheet", meta: "PDF • Add Google Drive link", url: "" }]
  },
  {
    id: `${prefix}-chem`,
    name: "Chemistry",
    short: "C",
    color: "#059669",
    lectures: [{ id: `${prefix}-c-l1`, title: "Lecture 1 — Core Concepts One-Shot", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }],
    notes: [{ id: `${prefix}-c-n1`, title: "Chemistry Reactions & Notes PDF", meta: "PDF • Add Google Drive link", url: "" }],
    dpps: [{ id: `${prefix}-c-d1`, title: "DPP 01 — Chemistry MCQs", meta: "PDF • Add Google Drive link", url: "" }]
  },
  {
    id: `${prefix}-math-bio`,
    name: "Maths / Biology",
    short: "MB",
    color: "#B91C1C",
    lectures: [{ id: `${prefix}-mb-l1`, title: "Lecture 1 — Chapter 1 Complete", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }],
    notes: [{ id: `${prefix}-mb-n1`, title: "Chapter 1 Formula / Diagram Notes", meta: "PDF • Add Google Drive link", url: "" }],
    dpps: [{ id: `${prefix}-mb-d1`, title: "DPP 01 — Practice Set", meta: "PDF • Add Google Drive link", url: "" }]
  }
];

const makeGovtSubjects = (prefix) => [
  {
    id: `${prefix}-quant`,
    name: "Quantitative Aptitude",
    short: "Q",
    color: "#0284C7",
    lectures: [{ id: `${prefix}-q-l1`, title: "Lecture 1 — Percentage & Ratio Basics", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }],
    notes: [{ id: `${prefix}-q-n1`, title: "Quant Short Tricks PDF", meta: "PDF • Add Google Drive link", url: "" }],
    dpps: [{ id: `${prefix}-q-d1`, title: "DPP 01 — Speed Practice Set", meta: "PDF • Add Google Drive link", url: "" }]
  },
  {
    id: `${prefix}-reas`,
    name: "Reasoning",
    short: "R",
    color: "#7C3AED",
    lectures: [{ id: `${prefix}-r-l1`, title: "Lecture 1 — Series & Coding-Decoding", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }],
    notes: [{ id: `${prefix}-r-n1`, title: "Reasoning Notes PDF", meta: "PDF • Add Google Drive link", url: "" }],
    dpps: [{ id: `${prefix}-r-d1`, title: "DPP 01 — Mixed Reasoning Quiz", meta: "PDF • Add Google Drive link", url: "" }]
  },
  {
    id: `${prefix}-gk`,
    name: "GK / GS & Current Affairs",
    short: "GK",
    color: "#DC2626",
    lectures: [{ id: `${prefix}-g-l1`, title: "Lecture 1 — Static GK Marathon", meta: "Add official free YouTube link", youtubeId: "", playlistId: "", videoUrl: "" }],
    notes: [{ id: `${prefix}-g-n1`, title: "Monthly Current Affairs PDF", meta: "PDF • Add Google Drive link", url: "" }],
    dpps: [{ id: `${prefix}-g-d1`, title: "DPP 01 — PYQ Practice Set", meta: "PDF • Add Google Drive link", url: "" }]
  }
];

const BATCHES = [
  // Next Toppers
  {
    id: "nt-class9-foundation",
    platformId: "nexttoppers",
    title: "Class 9th — Foundation & Boards",
    tag: "CLASS 9",
    gradient: "linear-gradient(135deg, #0D9488 0%, #115E59 100%)",
    desc: "Structured Maths, Science, SST, English & Hindi lectures, notes and DPPs inside FreeBatchPro.",
    subjects: makeBoardSubjects("nt9")
  },
  {
    id: "nt-class9-revision",
    platformId: "nexttoppers",
    title: "Class 9th — Fast-Track Revision",
    tag: "REVISION",
    gradient: "linear-gradient(135deg, #161512 0%, #0F766E 100%)",
    desc: "One-shot revision track for final exams with quick notes and practice DPPs.",
    subjects: makeBoardSubjects("nt9r")
  },
  {
    id: "nt-class10-boards",
    platformId: "nexttoppers",
    title: "Class 10th — Boards Complete",
    tag: "CLASS 10",
    gradient: "linear-gradient(135deg, #0F3D91 0%, #0D9488 100%)",
    desc: "Board-focused subjects organized cleanly with chapter-wise video player, notes & DPPs.",
    subjects: makeBoardSubjects("nt10")
  },
  {
    id: "nt-class11-sci",
    platformId: "nexttoppers",
    title: "Class 11th — Science Track",
    tag: "CLASS 11",
    gradient: "linear-gradient(135deg, #1E293B 0%, #0284C7 100%)",
    desc: "Physics, Chemistry & Maths/Biology foundation structured for Class 11 students.",
    subjects: makeJeeNeetSubjects("nt11")
  },
  // PW
  {
    id: "pw-class9-boards",
    platformId: "pw",
    title: "Class 9th — School & Foundation",
    tag: "CLASS 9",
    gradient: "linear-gradient(135deg, #111111 0%, #3F3F46 100%)",
    desc: "Class 9th board & foundation subjects with in-site player, notes & DPPs.",
    subjects: makeBoardSubjects("pw9")
  },
  {
    id: "pw-class10-boards",
    platformId: "pw",
    title: "Class 10th — Boards Track",
    tag: "CLASS 10",
    gradient: "linear-gradient(135deg, #18181B 0%, #B45309 100%)",
    desc: "Complete Class 10 subjects organized for distraction-free study.",
    subjects: makeBoardSubjects("pw10")
  },
  {
    id: "pw-jee-neet",
    platformId: "pw",
    title: "JEE / NEET — Core Prep",
    tag: "JEE / NEET",
    gradient: "linear-gradient(135deg, #111111 0%, #1D4ED8 100%)",
    desc: "Physics, Chemistry & Maths/Biology organized with lectures, notes & DPPs.",
    subjects: makeJeeNeetSubjects("pwjn")
  },
  // Master Sahab
  {
    id: "ms-class9-10",
    platformId: "mastersahab",
    title: "Class 9–10 — Boards Revision",
    tag: "BOARDS",
    gradient: "linear-gradient(135deg, #0F3D91 0%, #1E40AF 100%)",
    desc: "Clear chapter-by-chapter revision for school and board exams.",
    subjects: makeBoardSubjects("ms910")
  },
  // Mission Jeet
  {
    id: "mj-foundation",
    platformId: "missionjeet",
    title: "School Boards Foundation",
    tag: "CLASS 9–12",
    gradient: "linear-gradient(135deg, #EA580C 0%, #9A3412 100%)",
    desc: "Structured boards foundation subjects with notes & practice sheets.",
    subjects: makeBoardSubjects("mj1")
  },
  // Allen / Vibrant / Unacademy Offline
  {
    id: "allen-jee-neet",
    platformId: "allen",
    title: "JEE / NEET — Revision Modules",
    tag: "JEE / NEET",
    gradient: "linear-gradient(135deg, #16A34A 0%, #14532D 100%)",
    desc: "Physics, Chemistry & Maths/Biology practice track.",
    subjects: makeJeeNeetSubjects("al1")
  },
  {
    id: "vibrant-jee",
    platformId: "vibrant",
    title: "JEE Main & Adv — Core Track",
    tag: "JEE",
    gradient: "linear-gradient(135deg, #B91C1C 0%, #7F1D1D 100%)",
    desc: "Concept lectures, revision notes & numerical DPPs.",
    subjects: makeJeeNeetSubjects("va1")
  },
  {
    id: "uo-offline",
    platformId: "unacademy",
    title: "Offline Centre Revision Pack",
    tag: "JEE / NEET",
    gradient: "linear-gradient(135deg, #059669 0%, #064E3B 100%)",
    desc: "PCM/PCB revision lectures, notes & DPP sheets.",
    subjects: makeJeeNeetSubjects("uo1")
  },
  // Govt Exam Platforms
  {
    id: "adda-ssc",
    platformId: "adda247",
    title: "SSC & Banking Complete Track",
    tag: "GOVT EXAMS",
    gradient: "linear-gradient(135deg, #DC2626 0%, #7F1D1D 100%)",
    desc: "Quant, Reasoning & GK/GS organized with notes & practice DPPs.",
    subjects: makeGovtSubjects("ad1")
  },
  {
    id: "sw-govt",
    platformId: "selectionway",
    title: "SSC & State Exam Foundation",
    tag: "GOVT EXAMS",
    gradient: "linear-gradient(135deg, #0284C7 0%, #0C4A6E 100%)",
    desc: "Structured competitive exam classes, PDFs & practice sets.",
    subjects: makeGovtSubjects("sw1")
  },
  {
    id: "cw-ssc",
    platformId: "careerwill",
    title: "SSC & Railway Complete Track",
    tag: "GOVT EXAMS",
    gradient: "linear-gradient(135deg, #1D4ED8 0%, #1E3A8A 100%)",
    desc: "Maths, Reasoning & GS organized inside FreeBatchPro.",
    subjects: makeGovtSubjects("cw1")
  },
  {
    id: "ex-railway",
    platformId: "exampur",
    title: "Police, Railway & Defence Pack",
    tag: "GOVT EXAMS",
    gradient: "linear-gradient(135deg, #101A36 0%, #1E293B 100%)",
    desc: "Competitive exam marathon lectures, notes & practice sets.",
    subjects: makeGovtSubjects("ex1")
  }
];
// End portal-data.js
