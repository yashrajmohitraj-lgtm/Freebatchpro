const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const safeUrl = u => {
  if (!u) return "";
  const s = String(u).trim();
  if (/^(javascript|data|vbscript):/i.test(s)) return "";
  return /^(https?:\/\/|\.\/|\/|[a-zA-Z0-9_-][a-zA-Z0-9_./-]*\.(html|png|jpg|jpeg|webp|svg|pdf)(\?.*)?$)/i.test(s) ? s : "";
};
const cleanYtId = v => {
  if (!v) return "";
  const s = String(v).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : "";
};
const lsG = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const lsS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const ssG = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const ssS = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} };

let toastT;
function toast(msg) {
  const el = $("toast"); el.textContent = msg; el.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), 2300);
}
function copyStr(txt) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(txt).then(() => toast("Copied!")).catch(() => fbCopy(txt));
  } else fbCopy(txt);
}
function fbCopy(txt, successMessage = "Copied!") {
  const a = document.createElement("textarea"); a.value = txt; a.style.position = "fixed"; a.style.opacity = "0";
  document.body.appendChild(a); a.select();
  try { document.execCommand("copy"); toast(successMessage); } catch { toast("Copy manually"); }
  a.remove();
}

function initConfig() {
  $("topOwnerText").textContent = `Made by ${SITE_CONFIG.ownerShort}`;
  $("brandMain").textContent = SITE_CONFIG.brandMain;
  $("brandBadge").textContent = SITE_CONFIG.brandBadge;
  $("heroBadge").textContent = SITE_CONFIG.heroBadge;
  $("heroSubtitle").textContent = SITE_CONFIG.heroSubtitle;
  $("footerCopy").textContent = `© ${SITE_CONFIG.year} ${SITE_CONFIG.brandMain}${SITE_CONFIG.brandBadge} — Organized & managed by ${SITE_CONFIG.ownerShort} (Mohit Raj)`;
  $("platformCountPill").textContent = `${PLATFORMS.length}+ PLATFORMS`;
  const tg = safeUrl(SITE_CONFIG.telegramUrl) || "#";
  ["topTgLink","navTgLink","ctaTgLink","noticeTgLink","reportTgLink"].forEach(id => { $(id).href = tg; });
  $("heroOfferBtn").href = safeUrl(SITE_CONFIG.smartlinkUrl) || tg;
  if (safeUrl(SITE_CONFIG.siteLogo)) $("brandLogoSlot").innerHTML = `<img src="${esc(safeUrl(SITE_CONFIG.siteLogo))}" alt="${esc(SITE_CONFIG.brandMain)}" />`;
  const ti = SITE_CONFIG.tickerItems.map(t => `<span class="ticker-item">${esc(t)}</span>`).join("");
  $("tickerTrack").innerHTML = ti + ti;
  $("statsGrid").innerHTML = SITE_CONFIG.stats.map(s => `<div class="stat-card"><div class="stat-val">${esc(s.val)}</div><div class="stat-lbl">${esc(s.lbl)}</div></div>`).join("");
  $("tracksGrid").innerHTML = TRACKS.map(t => {
    const category=/board/i.test(t.title)?"Boards & Foundation":/jee|neet/i.test(t.title)?"JEE / NEET":/ssc|govt/i.test(t.title)?"Govt Exams":/classroom|test/i.test(t.title)?"Class 9–12":"All";
    const matches=PLATFORMS.filter(p=>category==="All"||p.cats.includes(category));
    return `<div class="track-card"><div class="track-top"><h3>${esc(t.title)}</h3><span class="badge-free">• FREE</span></div><p>${esc(t.desc)}</p><div class="track-links">${matches.map(p=>`<button class="track-link" data-track-open="${esc(p.id)}">${esc(p.name)} <span>↗</span></button>`).join("")}</div></div>`;
  }).join("");
  $("tracksGrid").onclick=e=>{const b=e.target.closest("[data-track-open]");if(b)openPlat(b.dataset.trackOpen);};
  $("quotesGrid").innerHTML = QUOTES.map(q => `<div class="quote-card"><p>${esc(q.text)}</p><span>${esc(q.tag)}</span></div>`).join("");
  $("faqList").innerHTML = FAQS.map(f => `<div class="faq-item"><button class="faq-q"><span>${esc(f.q)}</span><span class="faq-icon">+</span></button><div class="faq-a">${esc(f.a)}</div></div>`).join("");
  document.querySelectorAll(".faq-q").forEach(b => b.onclick = () => b.parentElement.classList.toggle("open"));
  if (!SITE_CONFIG.showAdPlaceholders) document.querySelectorAll(".ad-slot").forEach(s => { if (s.querySelector('[data-placeholder="true"]')) s.classList.add("hidden"); });
  if (SITE_CONFIG.showAdBanner === false) $("stickyAd").classList.add("hidden");
  if (!SITE_CONFIG.stickyAdEnabled || SITE_CONFIG.showAdBanner === false || (!SITE_CONFIG.showAdPlaceholders && $("stickyAd").querySelector('[data-placeholder="true"]'))) { $("stickyAd").classList.add("hidden"); document.body.style.paddingBottom = "28px"; }
}

function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t); lsS("fbp_theme", t);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "dark" ? "#0E0E0E" : "#F4B82B");
  $("themeIcon").innerHTML = t === "dark"
    ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>'
    : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
}
setTheme(lsG("fbp_theme", "light") === "dark" ? "dark" : "light");
$("themeToggleBtn").onclick = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
$("tickerToggleBtn").onclick = () => { $("tickerToggleBtn").textContent = $("tickerTrack").classList.toggle("paused") ? "▶" : "II"; };

let activeFilter = "All", pinnedIds = lsG("fbp_pins", []), unlockedIds = new Set(), doneLecs = lsG("fbp_done_lecs", {}), currentId = null, playingLecId = null;
const STAR = pin => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${pin ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
const SHARE = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;

function renderChips() {
  $("filterChips").innerHTML = SITE_CONFIG.filterCategories.map(c => `<button class="chip ${activeFilter === c ? "active" : ""}" data-f="${esc(c)}">${esc(c === "Saved" ? "Saved ★" : c)}</button>`).join("");
  document.querySelectorAll("#filterChips .chip").forEach(b => b.onclick = () => { activeFilter = b.dataset.f; renderChips(); renderPlatforms(); });
}

function renderRecent() {
  const recent = lsG("fbp_recent", []).filter(id => PLATFORMS.some(p => p.id === id)).slice(0, 4);
  $("recentWrap").classList.toggle("hidden", !recent.length);
  $("recentList").innerHTML = recent.map(id => { const p=PLATFORMS.find(x=>x.id===id); return p ? `<button class="recent-pill" data-recent="${esc(p.id)}">${esc(p.name)}</button>` : ""; }).join("");
}
$("recentList").onclick = e => { const b=e.target.closest("[data-recent]"); if(b) openPlat(b.dataset.recent); };

function renderPlatforms() {
  const q = $("searchInput").value.trim().toLowerCase();
  $("clearSearchBtn").classList.toggle("show", Boolean(q));
  const list = PLATFORMS.filter(p => (!q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || p.cats.some(c => c.toLowerCase().includes(q))) && (activeFilter === "All" || (activeFilter === "Saved" ? pinnedIds.includes(p.id) : p.cats.includes(activeFilter))));
  $("platformLiveCount").textContent = `Showing ${list.length} of ${PLATFORMS.length} platforms`;
  renderRecent();
  list.sort((a, b) => (pinnedIds.includes(b.id) ? 1 : 0) - (pinnedIds.includes(a.id) ? 1 : 0));
  if (!list.length) {
    $("platformsGrid").innerHTML = `<div class="empty-state"><span>No matching platform found.</span><button class="btn-am" id="resetF">Show All Platforms</button></div>`;
    $("resetF").onclick = () => { $("searchInput").value = ""; activeFilter = "All"; renderChips(); renderPlatforms(); };
    return;
  }
  $("platformsGrid").innerHTML = list.map(p => {
    const pin = pinnedIds.includes(p.id), ok = unlockedIds.has(p.id), lu = safeUrl(p.logo);
    const hasP = (p.lectures && p.lectures.length) || (p.notes && p.notes.length);
    const lbl = SITE_CONFIG.smartlinkUrl && !ok ? "Unlock Link (1/2) →" : (hasP ? "Open Player →" : "Open Batches →");
    return `<article class="plat-card"><div class="plat-top"><div class="plat-logo ${p.darkLogoBg ? "dark-bg" : ""}">${lu ? `<img src="${esc(lu)}" alt="${esc(p.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"/>` : ""}<div class="plat-mono" style="background:${esc(p.color)};display:${lu ? "none" : "grid"}">${esc(p.short)}</div></div><div class="plat-info"><div class="plat-name-wrap"><h3 class="plat-name">${esc(p.name)}</h3>${p.isNew ? '<span class="badge-new">NEW</span>' : ""}${hasP ? '<span class="badge-player">PLAYER</span>' : ""}</div><div class="plat-cat">${esc(p.cats[0] || "")}</div></div><div class="plat-mini"><button class="mini-btn ${pin ? "pinned" : ""}" data-pin="${esc(p.id)}" aria-label="Pin ${esc(p.name)}">${STAR(pin)}</button><button class="mini-btn" data-copy-link="${esc(p.id)}" aria-label="Copy ${esc(p.name)} link" title="Copy link"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button><button class="mini-btn" data-share="${esc(p.id)}" aria-label="Share ${esc(p.name)}">${SHARE}</button></div></div><p class="plat-desc">${esc(p.desc)}</p><button class="open-btn ${ok ? "unlocked" : ""}" data-open="${esc(p.id)}">${lbl}</button></article>`;
  }).join("");
}

$("platformsGrid").onclick = e => {
  const pb = e.target.closest("[data-pin]"), cb = e.target.closest("[data-copy-link]"), sb = e.target.closest("[data-share]"), ob = e.target.closest("[data-open]");
  if (pb) { const id = pb.dataset.pin; pinnedIds = pinnedIds.includes(id) ? pinnedIds.filter(x => x !== id) : [...pinnedIds, id]; lsS("fbp_pins", pinnedIds); toast(pinnedIds.includes(id) ? "Pinned to top ★" : "Removed"); renderPlatforms(); }
  else if (cb) { const p = PLATFORMS.find(x => x.id === cb.dataset.copyLink); if (p) copyPlatformUrl(p); }
  else if (sb) { const p = PLATFORMS.find(x => x.id === sb.dataset.share); shareSite(p ? p.name : ""); }
  else if (ob) openPlat(ob.dataset.open);
  else if (e.target.closest(".plat-card")?.querySelector('[data-open="nexttoppers"]')) openPlat("nexttoppers");
};

let redirectTimer = null;
function rememberPlatform(p) {
  lsS("fbp_recent", [p.id, ...lsG("fbp_recent", []).filter(id => id !== p.id)].slice(0,4)); renderRecent();
}
function copyPlatformUrl(p) {
  const url=safeUrl(p.url); if(!url)return toast("No link available");
  const done=()=>toast("Link copied!");
  if(navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(done).catch(()=>fbCopy(url,"Link copied!")); else fbCopy(url,"Link copied!");
}
function closeRedirect() {
  if(redirectTimer) clearTimeout(redirectTimer); redirectTimer=null;
  $("redirectOverlay").classList.remove("open"); $("redirectOverlay").setAttribute("aria-hidden","true");
}
function showRedirect(p,targetUrl) {
  let hostname=""; try { hostname=new URL(targetUrl,location.href).hostname.toLowerCase(); } catch {}
  $("redirectHeading").textContent=hostname.includes("nexthope") ? "Opening Nexthope" : `Opening ${p.name}`;
  $("redirectDetail").textContent=`${p.name} · Redirecting in a moment...`;
  $("redirectOpenNow").href=targetUrl;
  $("redirectLogo").innerHTML=safeUrl(SITE_CONFIG.siteLogo) ? `<img src="${esc(safeUrl(SITE_CONFIG.siteLogo))}" alt="FreeBatchPro logo">` : '<div class="f-bars"><span></span><span></span><span></span></div>';
  $("redirectOverlay").classList.add("open"); $("redirectOverlay").setAttribute("aria-hidden","false");
  redirectTimer=setTimeout(()=>{redirectTimer=null;window.location.href=targetUrl;},1200);
}
function openPlat(id) {
  const p=PLATFORMS.find(x=>x.id===id); if(!p)return;
  if (id === "nexttoppers") {
    rememberPlatform(p);
    window.location.assign(p.url);
    return;
  }
  const sm=safeUrl(SITE_CONFIG.smartlinkUrl);
  if(sm && !unlockedIds.has(id)){window.open(sm,"_blank","noopener,noreferrer");unlockedIds.add(id);renderPlatforms();toast(`Unlocked! Tap again for ${p.name}`);return;}
  if((p.lectures&&p.lectures.length)||(p.notes&&p.notes.length)){openCourse(p);return;}
  const tu=safeUrl(p.url);
  if(tu && /^https?:\/\//i.test(tu)){rememberPlatform(p);showRedirect(p,tu);}
  else if(tu)window.location.href=tu;
  else toast(`${p.name}: link ya lectures data.js mein add karein!`);
}

function openCourse(p) {
  currentId = p.id;
  playingLecId = null;
  $("courseModalTitle").textContent = p.name;
  $("courseModalMeta").textContent = p.desc;
  const eu = safeUrl(p.url), eb = $("courseExternalBtn");
  if (eu) { eb.href = eu; eb.classList.remove("hidden"); } else eb.classList.add("hidden");
  $("lecturesPanel").classList.remove("hidden");
  $("notesPanel").classList.add("hidden");
  $("courseLecturesTab").classList.add("active");
  $("courseNotesTab").classList.remove("active");
  renderCourse(p, false);
  $("courseModal").classList.add("open");
}

function renderCourse(p, skipIframe) {
  const lecs = p.lectures || [], notes = p.notes || [], done = doneLecs[p.id] || [];
  const cnt = lecs.filter(l => done.includes(l.id)).length;
  $("courseProgressText").textContent = `${cnt} / ${lecs.length} lectures completed`;
  $("courseProgressBar").style.width = lecs.length ? `${Math.round(cnt / lecs.length * 100)}%` : "0%";
  if (!skipIframe) {
    if (lecs.length) {
      const target = lecs.find(l => l.id === playingLecId) || lecs[0];
      playingLecId = target.id;
      const y = cleanYtId(target.youtubeId);
      $("playerFrameWrap").innerHTML = y ? `<iframe src="https://www.youtube-nocookie.com/embed/${y}?rel=0&modestbranding=1" title="${esc(target.title)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>` : "<span>Add valid YouTube ID</span>";
    } else {
      $("playerFrameWrap").innerHTML = "<span>No embedded lectures yet. Check Notes tab.</span>";
    }
  }
  $("lecturesPanel").innerHTML = lecs.length ? lecs.map(l => `<div class="lec-item ${playingLecId === l.id ? "active" : ""}"><input type="checkbox" ${done.includes(l.id) ? "checked" : ""} data-ld="${esc(l.id)}"/><span>${esc(l.title)}</span><button class="lec-play" data-lp="${esc(l.id)}">Play</button></div>`).join("") : "<p>No lectures added yet.</p>";
  $("notesPanel").innerHTML = notes.length ? notes.map(n => `<div class="lec-item"><span>${esc(n.title)}</span>${safeUrl(n.url) ? `<a class="lec-play" href="${esc(safeUrl(n.url))}" target="_blank" rel="noopener noreferrer">Open PDF ↗</a>` : ""}</div>`).join("") : "<p>No notes added yet.</p>";
}

$("lecturesPanel").onclick = e => {
  const b = e.target.closest("[data-lp]"), p = PLATFORMS.find(x => x.id === currentId); if (!b || !p) return;
  const lec = p.lectures.find(l => l.id === b.dataset.lp); if (!lec) return;
  playingLecId = lec.id;
  const y = cleanYtId(lec.youtubeId);
  $("playerFrameWrap").innerHTML = y ? `<iframe src="https://www.youtube-nocookie.com/embed/${y}?rel=0&modestbranding=1&autoplay=1" title="${esc(lec.title)}" allow="autoplay; encrypted-media" allowfullscreen></iframe>` : "<span>Invalid YouTube ID</span>";
  renderCourse(p, true);
};
$("lecturesPanel").onchange = e => {
  const cb = e.target.closest("[data-ld]"); if (!cb || !currentId) return;
  const s = new Set(doneLecs[currentId] || []); cb.checked ? s.add(cb.dataset.ld) : s.delete(cb.dataset.ld);
  doneLecs[currentId] = [...s]; lsS("fbp_done_lecs", doneLecs);
  const p = PLATFORMS.find(x => x.id === currentId); if (p) renderCourse(p, true);
};
$("courseLecturesTab").onclick = () => { $("courseLecturesTab").classList.add("active"); $("courseNotesTab").classList.remove("active"); $("lecturesPanel").classList.remove("hidden"); $("notesPanel").classList.add("hidden"); };
$("courseNotesTab").onclick = () => { $("courseNotesTab").classList.add("active"); $("courseLecturesTab").classList.remove("active"); $("notesPanel").classList.remove("hidden"); $("lecturesPanel").classList.add("hidden"); };

function shareSite(name) {
  const url = location.href, text = name ? `Check ${name} on FreeBatchPro!` : "Stop paying for courses — FreeBatchPro by MR";
  if (navigator.share) navigator.share({ title: "FreeBatchPro", text, url }).catch(() => {}); else copyStr(url);
}
$("shareSiteBtn").onclick = () => shareSite("");
$("searchInput").oninput = renderPlatforms;
$("redirectCancel").onclick = closeRedirect;
$("redirectOverlay").addEventListener("click",e=>{if(e.target===$("redirectOverlay"))closeRedirect();});
$("clearSearchBtn").onclick = () => { $("searchInput").value = ""; renderPlatforms(); $("searchInput").focus(); };

const closeModals = () => document.querySelectorAll(".modal-bg.open").forEach(m => { if (m.id === "noticeModal") ssS("fbp_ns_v2", "1"); if (m.id === "courseModal") { $("playerFrameWrap").innerHTML = "Select a lecture below."; playingLecId = null; } m.classList.remove("open"); });
document.querySelectorAll("[data-modal]").forEach(b => b.onclick = () => $(b.dataset.modal)?.classList.add("open"));
document.querySelectorAll("[data-close]").forEach(b => b.onclick = closeModals);
document.querySelectorAll(".modal-bg").forEach(bg => bg.onclick = e => { if (e.target === bg) closeModals(); });
document.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => copyStr($(b.dataset.copy).innerText));
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeRedirect(); closeModals(); $("toolsDrawer").classList.remove("open"); } });

$("closeStickyAd").onclick = () => { $("stickyAd").classList.add("hidden"); document.body.style.paddingBottom = "24px"; };
addEventListener("scroll", () => $("scrollTopBtn").classList.toggle("show", scrollY > 380));
$("scrollTopBtn").onclick = () => scrollTo({ top: 0, behavior: "smooth" });
$("openToolsBtn").onclick = () => $("toolsDrawer").classList.add("open");
$("closeToolsBtn").onclick = () => $("toolsDrawer").classList.remove("open");
$("toolsDrawer").onclick = e => { if (e.target === $("toolsDrawer")) $("toolsDrawer").classList.remove("open"); };
document.querySelectorAll("[data-tool]").forEach(t => t.onclick = () => { document.querySelectorAll("[data-tool],.tool-panel").forEach(x => x.classList.remove("active")); t.classList.add("active"); $(`panel-${t.dataset.tool}`).classList.add("active"); });

let tMins = 25, rem = 1500, tid = null, sess = lsG("fbp_sess", 0);
const updT = () => { $("timerDisplay").textContent = `${String(Math.floor(rem / 60)).padStart(2,"0")}:${String(rem % 60).padStart(2,"0")}`; $("sessionCountText").textContent = `Completed focus sessions: ${sess}`; };
const setTM = m => { clearInterval(tid); tid = null; tMins = Math.min(180, Math.max(1, Math.round(m))); rem = tMins * 60; $("timerStartBtn").textContent = "Start"; updT(); };
document.querySelectorAll("#timerModeBtns .chip").forEach(b => b.onclick = () => { document.querySelectorAll("#timerModeBtns .chip").forEach(c => c.classList.remove("active")); b.classList.add("active"); setTM(Number(b.dataset.mins)); });
$("applyCustomMinsBtn").onclick = () => { const v = Number($("customMinsInput").value); if (!v || v < 1 || v > 180) return toast("Enter 1–180 min"); document.querySelectorAll("#timerModeBtns .chip").forEach(c => c.classList.remove("active")); setTM(v); toast(`Set to ${tMins} min`); };
$("timerStartBtn").onclick = () => {
  if (tid) { clearInterval(tid); tid = null; $("timerStartBtn").textContent = "Resume"; return; }
  $("timerStartBtn").textContent = "Pause";
  tid = setInterval(() => {
    rem--;
    if (rem <= 0) {
      clearInterval(tid); tid = null; rem = 0; $("timerStartBtn").textContent = "Start"; sess++; lsS("fbp_sess", sess);
      try { const ctx = new (AudioContext || webkitAudioContext)(), o = ctx.createOscillator(); o.frequency.value = 660; o.connect(ctx.destination); o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 320); } catch {}
      toast("Session complete!");
    }
    updT();
  }, 1000);
};
$("timerResetBtn").onclick = () => setTM(tMins);
updT();

let todos = lsG("fbp_todos", []);
const rTodos = () => {
  const d = todos.filter(x => x.done).length;
  $("todoStats").textContent = `${d} / ${todos.length} completed`;
  $("todoBar").style.width = todos.length ? `${Math.round(d / todos.length * 100)}%` : "0%";
  $("todoList").innerHTML = todos.map((t, i) => `<li class="todo-item ${t.done ? "done" : ""}"><input type="checkbox" ${t.done ? "checked" : ""} data-ti="${i}"/><span>${esc(t.text)}</span><button class="todo-del" data-td="${i}" aria-label="Delete task">×</button></li>`).join("");
};
$("todoList").onchange = e => { const c = e.target.closest("[data-ti]"); if (!c) return; todos[c.dataset.ti].done = c.checked; lsS("fbp_todos", todos); rTodos(); };
$("todoList").onclick = e => { const b = e.target.closest("[data-td]"); if (!b) return; todos.splice(b.dataset.td, 1); lsS("fbp_todos", todos); rTodos(); };
$("clearDoneBtn").onclick = () => { todos = todos.filter(x => !x.done); lsS("fbp_todos", todos); rTodos(); toast("Cleared done tasks"); };
$("todoForm").onsubmit = e => { e.preventDefault(); const v = $("todoInput").value.trim(); if (!v) return; todos.push({ text: v, done: false }); lsS("fbp_todos", todos); $("todoInput").value = ""; rTodos(); };
rTodos();

const calc = () => {
  const o = parseFloat($("marksObt").value), t = parseFloat($("marksTot").value);
  if (isNaN(o) || isNaN(t) || t <= 0 || o < 0) { $("calcPct").textContent = "0%"; $("calcNote").textContent = "Enter valid marks above"; return; }
  const p = o / t * 100;
  $("calcPct").textContent = `${p.toFixed(2).replace(/\.00$/, "")}%`;
  $("calcNote").textContent = p >= 90 ? "Outstanding!" : p >= 75 ? "Distinction" : p >= 60 ? "First Division" : p >= 45 ? "Second Division" : p >= 33 ? "Passed — keep pushing!" : "Needs more practice";
};
$("marksObt").oninput = calc;
$("marksTot").oninput = calc;

initConfig();
renderChips();
renderPlatforms();
renderRecent();
if (SITE_CONFIG.showNoticePopup && !ssG("fbp_ns_v2")) setTimeout(() => $("noticeModal").classList.add("open"), 700);
// End app.js
