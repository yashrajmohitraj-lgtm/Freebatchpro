/* =====================================================================
   FreeBatchPro — Homepage Config & Data File
   Sirf is file ko edit karke links, logos, notices aur ticker badlo.
   ===================================================================== */
const SITE_CONFIG = {
  brandMain: "FreeBatch",
  brandBadge: "Pro",
  ownerShort: "MR",
  year: "2026",
  siteLogo: "logos/1797686058497.png", // FreeBatchPro logo
  telegramUrl: "https://t.me/Freebatchpro",
  smartlinkUrl: "", // Adsterra Smartlink URL (khaali = direct open)
  heroBadge: "INDIA'S FREE LEARNING HUB",
  heroSubtitle: "Study links, batch updates, and daily focus tools across 11+ platforms — organized in one clean place. No sign-up required.",
  showNoticePopup: true,
  showAdPlaceholders: true,
  showAdBanner: false, // Hide the empty sticky ad placeholder by default // false karne par khaali dashed boxes chhup jayenge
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
    "• 11 Platforms: Open study resources directly on the external platform",
    "• Study Tools: Focus Timer, To-Do List & Marks % Calculator",
    "• Telegram: Follow t.me/Freebatchpro for backup links and updates"
  ]
};

const PLATFORMS = [
  { id: "pw", name: "PW", short: "PW", color: "#111111", cats: ["JEE / NEET", "Class 9–12", "Boards & Foundation"], desc: "Open PW study resources directly on the external platform.", logo: "logos/1797686602311.png", url: "https://pw.studyparcham.in/generate?platform=pw", isNew: false, lectures: [], notes: [] },
  { id: "nexttoppers", name: "Next Toppers", short: "NT", color: "#0D9488", cats: ["Class 9–12", "Boards & Foundation"], desc: "Open Next Toppers board and foundation resources directly.", logo: "logos/1797686366339.png", url: "https://apps.nexthope.sbs/nexttopper/", isNew: false, lectures: [], notes: [] },
  { id: "adda247", name: "Adda247", short: "A24", color: "#DC2626", cats: ["Govt Exams"], desc: "Open Adda247 banking, SSC and government exam resources directly.", logo: "logos/1797601242919.png", url: "https://studypanda.live/adda247", isNew: false, lectures: [], notes: [] },
  { id: "selectionway", name: "Selection Way", short: "SW", color: "#0284C7", cats: ["Govt Exams"], desc: "Open Selection Way government and SSC exam resources directly.", logo: "logos/1797686492536.png", url: "https://apps.nexthope.sbs/sw/", isNew: false, lectures: [], notes: [] },
  { id: "allen", name: "Allen", short: "AL", color: "#16A34A", cats: ["JEE / NEET", "Class 9–12"], desc: "JEE, NEET & classroom revision modules.", logo: "logos/1797599604877.png", url: "https://apps.nexthope.sbs/Allen", isNew: false, lectures: [], notes: [] },
  { id: "missionjeet", name: "Mission Jeet", short: "MJ", color: "#EA580C", cats: ["Class 9–12", "Boards & Foundation"], desc: "Open Mission Jeet school, board and foundation resources directly.", logo: "logos/IMG_20261218_203057.png", url: "https://platform.studyparcham.site/missionjeet", isNew: false, lectures: [], notes: [] },
  { id: "vibrant", name: "Vibrant Academy", short: "VA", color: "#B91C1C", cats: ["JEE / NEET"], desc: "Open Vibrant Academy JEE preparation resources directly.", logo: "logos/1797686538494.png", url: "https://platform.studyparcham.site/vibrant", isNew: false, lectures: [], notes: [] },
  { id: "careerwill", name: "Careerwill", short: "CW", color: "#1D4ED8", cats: ["Govt Exams"], desc: "Open Careerwill competitive exam resources directly.", logo: "logos/1797670427383.png", url: "https://apps.nexthope.sbs/careerwill/", isNew: true, lectures: [], notes: [] },
  { id: "unacademy", name: "Unacademy Offline", short: "UO", color: "#059669", cats: ["JEE / NEET"], desc: "Open Unacademy Offline learning resources directly.", logo: "logos/1797670432405.png", url: "https://apps.nexthope.sbs/uncoffline/", isNew: true, lectures: [], notes: [] },
  { id: "mastersahab", name: "Master Sahab", short: "MS", color: "#0F3D91", cats: ["Class 9–12", "Boards & Foundation"], desc: "Open Master Sahab board and revision resources directly.", logo: "logos/1797690291726.png", url: "https://apps.nexthope.sbs/mastersahab/", isNew: true, lectures: [], notes: [] },
  { id: "exampur", name: "Exampur", short: "EX", color: "#101A36", darkLogoBg: true, cats: ["Govt Exams"], desc: "Open Exampur police, railway, SSC and state exam resources directly.", logo: "logos/IMG_20261219_142525.png", url: "https://apps.nexthope.sbs/exampur/", isNew: true, lectures: [], notes: [] }
];

const TRACKS = [
  { title: "Boards Foundation", desc: "Open direct platform links for Class 9–10 board and foundation study resources." },
  { title: "JEE / NEET Complete Prep", desc: "Access JEE and NEET preparation resources through direct external platform links." },
  { title: "Classroom & Test Series", desc: "Find classroom learning, revision schedules, practice and test-series resources." },
  { title: "SSC & State Govt Exams", desc: "Direct links to CGL, CHSL, police and state-level exam preparation platforms." },
  { title: "SSC, Railway & Defence", desc: "Explore SSC, RRB, NTPC, Group-D and defence preparation resources." },
  { title: "Offline Centre Resources", desc: "Access available classroom and offline-centre learning resources directly." }
];

const QUOTES = [
  { text: "\"Consistency beats intensity. Show up for 2 focused hours daily.\"", tag: "— Daily Focus" },
  { text: "\"Stop collecting 50 playlists. Pick one track and finish it cleanly.\"", tag: "— Smart Study" },
  { text: "\"Every question you solve today removes fear on exam day.\"", tag: "— Exam Prep" }
];

const FAQS = [
  { q: "How do I open a platform?", a: "Choose any platform card to open its external study link in a new browser tab. Search and category filters help you find a platform quickly." },
  { q: "What if a platform link stops working?", a: "Use Report / Contribute to share the issue, then check the official Telegram channel for backup links and updates." },
  { q: "How do I save my favorite platforms?", a: "Tap the star icon on any platform card to pin it to the top and under the Saved ★ filter." },
  { q: "What can I do in Study Tools?", a: "Open Study Tools to use the focus Timer, To-Do list and Marks % calculator." },
  { q: "Where can I find backup links?", a: "Join the official Telegram channel at https://t.me/Freebatchpro for backup links and updates." },
  { q: "How do I install FreeBatchPro like an app?", a: "In Android Chrome tap menu (⋮) → Add to Home screen or Install app." }
];
// End data.js
