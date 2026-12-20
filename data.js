/* =====================================================================
   FreeBatchPro — Homepage Config & Data File
   Sirf is file ko edit karke links, logos, notices aur ticker badlo.
   ===================================================================== */
const SITE_CONFIG = {
  brandMain: "FreeBatch",
  brandBadge: "Pro",
  ownerShort: "MR",
  year: "2026",
  siteLogo: "", // e.g. "freebatchpro-logo.png" (khaali = clean F-bars icon)
  telegramUrl: "https://t.me/Freebatchpro",
  smartlinkUrl: "", // Adsterra Smartlink URL (khaali = direct open)
  heroBadge: "INDIA'S FREE LEARNING HUB",
  heroSubtitle: "Study links, batch updates, and daily focus tools across 11+ platforms — organized in one clean place. No sign-up required.",
  showNoticePopup: true,
  showAdPlaceholders: true, // false karne par khaali dashed boxes chhup jayenge
  stickyAdEnabled: true,
  defaultTheme: "light", // "light" ya "dark"
  filterCategories: ["All", "Saved", "Boards & Foundation", "Class 9–12", "JEE / NEET", "Govt Exams"],
  stats: [
    { val: "11+", lbl: "Platforms Listed" },
    { val: "₹0", lbl: "Cost Forever" },
    { val: "24/7", lbl: "Always Live" },
    { val: "0", lbl: "Sign-Up Needed" }
  ],
  tickerItems: [
    "• New App Portal Live: Enroll in Batches, Browse Subjects, Lectures, Notes & DPPs",
    "• 4 New Platforms Added: Careerwill, Unacademy Offline, Master Sahab & Exampur",
    "• Built-in Study Tools: Focus Timer, To-Do List & Marks Calculator",
    "• Join Official Telegram (t.me/Freebatchpro) for Live Backup Links"
  ]
};

// Saare platform cards ab seedha tumhare apne FreeBatchPro portal (portal.html) par khulenge.
// Batches, Subjects, Lectures, Notes aur DPPs badalne ke liye portal-data.js edit karein.
const PLATFORMS = [
  { id: "pw", name: "PW", short: "PW", color: "#111111", cats: ["JEE / NEET", "Class 9–12", "Boards & Foundation"], desc: "JEE, NEET, Class 9–12 & Foundation batches inside FreeBatchPro.", logo: "", url: "portal.html?platform=pw", isNew: false, lectures: [], notes: [] },
  { id: "nexttoppers", name: "Next Toppers", short: "NT", color: "#0D9488", cats: ["Class 9–12", "Boards & Foundation"], desc: "Focused board exam & foundation batches with Notes & DPPs.", logo: "", url: "portal.html?platform=nexttoppers", isNew: false, lectures: [], notes: [] },
  { id: "adda247", name: "Adda247", short: "A24", color: "#DC2626", cats: ["Govt Exams"], desc: "Banking, SSC & state competitive exam prep batches.", logo: "", url: "portal.html?platform=adda247", isNew: false, lectures: [], notes: [] },
  { id: "selectionway", name: "Selection Way", short: "SW", color: "#0284C7", cats: ["Govt Exams"], desc: "New way of learning for Govt & SSC exams.", logo: "", url: "portal.html?platform=selectionway", isNew: false, lectures: [], notes: [] },
  { id: "allen", name: "Allen", short: "AL", color: "#16A34A", cats: ["JEE / NEET", "Class 9–12"], desc: "JEE, NEET & classroom revision modules.", logo: "", url: "portal.html?platform=allen", isNew: false, lectures: [], notes: [] },
  { id: "missionjeet", name: "Mission Jeet", short: "MJ", color: "#EA580C", cats: ["Class 9–12", "Boards & Foundation"], desc: "Structured school boards & foundation prep.", logo: "", url: "portal.html?platform=missionjeet", isNew: false, lectures: [], notes: [] },
  { id: "vibrant", name: "Vibrant Academy", short: "VA", color: "#B91C1C", cats: ["JEE / NEET"], desc: "Dedicated JEE Advanced & Main coaching tracks.", logo: "", url: "portal.html?platform=vibrant", isNew: false, lectures: [], notes: [] },
  { id: "careerwill", name: "Careerwill", short: "CW", color: "#1D4ED8", cats: ["Govt Exams"], desc: "Popular SSC, Railway & competitive exam batches.", logo: "", url: "portal.html?platform=careerwill", isNew: true, lectures: [], notes: [] },
  { id: "unacademy", name: "Unacademy Offline", short: "UO", color: "#059669", cats: ["JEE / NEET"], desc: "Offline centre modules & test series updates.", logo: "", url: "portal.html?platform=unacademy", isNew: true, lectures: [], notes: [] },
  { id: "mastersahab", name: "Master Sahab", short: "MS", color: "#0F3D91", cats: ["Class 9–12", "Boards & Foundation"], desc: "Clear Class 9–12 Boards & revision batches.", logo: "", url: "portal.html?platform=mastersahab", isNew: true, lectures: [], notes: [] },
  { id: "exampur", name: "Exampur", short: "EX", color: "#101A36", darkLogoBg: true, cats: ["Govt Exams"], desc: "Police, Railway, SSC & state govt exam prep.", logo: "", url: "portal.html?platform=exampur", isNew: true, lectures: [], notes: [] }
];

const TRACKS = [
  { title: "Boards Foundation", desc: "Structured Class 9th & 10th board preparation batches, notes & DPPs." },
  { title: "JEE / NEET Complete Prep", desc: "Full PCM & PCB study resources inside the FreeBatchPro Portal." },
  { title: "Classroom & Test Series", desc: "Regular revision schedules, practice sheets & mock test links." },
  { title: "SSC & State Govt Exams", desc: "CGL, CHSL, Police & state-level competitive exam resources." },
  { title: "SSC, Railway & Defence", desc: "Dedicated RRB, NTPC, Group-D & Defence batch updates." },
  { title: "Offline Centre Resources", desc: "Organized classroom modules and offline centre batch support." }
];

const QUOTES = [
  { text: "\"Consistency beats intensity. Show up for 2 focused hours daily.\"", tag: "— Daily Focus" },
  { text: "\"Stop collecting 50 playlists. Pick one track and finish it cleanly.\"", tag: "— Smart Study" },
  { text: "\"Every question you solve today removes fear on exam day.\"", tag: "— Exam Prep" }
];

const FAQS = [
  { q: "Is FreeBatchPro completely free to use?", a: "Yes. FreeBatchPro is organized for students with zero subscription fee and no sign-up required." },
  { q: "How do Enroll Now and Study work?", a: "Open any platform to enter the FreeBatchPro Portal. Tap Enroll Now on any batch — it saves in your browser and changes to Study Now so you can open Subjects, Lectures, Notes and DPPs." },
  { q: "What if a batch link or lecture stops working?", a: "Tap \"Report / Contribute\" in the footer to copy a quick message and send it on our official Telegram channel for a backup link." },
  { q: "How do I save my favorite platforms?", a: "Tap the star icon on any platform card to pin it to the top and under the \"Saved ★\" filter." },
  { q: "Can I contribute my notes or free playlists?", a: "Yes. Open \"Report / Contribute\" in the footer, copy the Notes / Free Playlist template, and send it on Telegram." },
  { q: "Where are the Pomodoro timer and To-Do list?", a: "Tap the amber wrench icon in the top floating header anytime to open Study Tools." },
  { q: "How do I install FreeBatchPro like an app?", a: "In Android Chrome tap menu (⋮) → \"Add to Home screen\" or \"Install app\"." }
];
// End data.js
