/* Hope Community Church app
   Devotional plans, announcements and sermon series are edited at /admin (Decap CMS).
   Church info (times, groups, staff, giving) lives in content/app.json. */

const state = { app: null, plans: [], messages: [], themes: {}, sermons: null, events: null, verses: [] };
const $view = document.getElementById("view");
const $top = document.getElementById("topbar");

/* ---------- helpers ---------- */
const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paras = (s = "") => s.split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
/* Paragraphs plus lists: lines starting "1." become a numbered list, lines starting "*" or "-" a bulleted one. */
function rich(s = "") {
  const out = [];
  for (const block of String(s).split(/\n\s*\n/)) {
    let text = [], list = null;
    const flushText = () => { if (text.length) out.push(`<p>${text.map(esc).join("<br>")}</p>`); text = []; };
    const flushList = () => { if (list) out.push(`<${list.tag}>${list.items.map(i => `<li>${esc(i)}</li>`).join("")}</${list.tag}>`); list = null; };
    for (const raw of block.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      const m = line.match(/^(\d+[.)]|[*•\-])\s+(.*)$/);
      if (m) {
        const tag = /\d/.test(m[1]) ? "ol" : "ul";
        flushText();
        if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
        list.items.push(m[2]);
      } else { flushList(); text.push(line); }
    }
    flushText(); flushList();
  }
  return out.join("");
}
/* "Psalm 103:2; Philippians 2:14" -> links that open each passage */
const scriptureLinks = (refs = "") => String(refs).split(";").map(r => r.trim()).filter(Boolean)
  .map(r => `<a href="https://www.biblegateway.com/passage/?search=${encodeURIComponent(r)}" target="_blank" rel="noopener" onclick="return openPassage(event, this.textContent)">${esc(r)}</a>`).join(" · ");
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtDate = (iso, opts = { weekday: "long", month: "long", day: "numeric" }) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", opts);
const ext = (url, label, cls = "", aria = "") => `<a href="${esc(url)}" target="_blank" rel="noopener" class="${cls}"${aria ? ` aria-label="${esc(aria)}"` : ""}>${label}</a>`;
const chev = `<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>`;
const playIcon = `<span class="play"><svg viewBox="0 0 24 24" fill="#fff"><path d="M6 4l14 8-14 8z"/></svg></span>`;
const yt = path => `https://www.youtube-nocookie.com/embed/${path}`;
const uploadsList = () => "UU" + state.app.youtube.channelId.slice(2);
const iframe = (src, title) => `<div class="video"><iframe src="${src}" title="${esc(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;

/* ---------- Devotional plan progress, saved on this device ----------
   { planId: { started: "YYYY-MM-DD", done: { "1": "YYYY-MM-DD", ... }, finished: "YYYY-MM-DD" } }
   Days are numbered from 1. */
const PROG_KEY = "hcc-plan-progress";
const allProgress = () => { try { return JSON.parse(localStorage.getItem(PROG_KEY) || "{}"); } catch { return {}; } };
const saveProgress = all => localStorage.setItem(PROG_KEY, JSON.stringify(all));
const planById = id => state.plans.find(p => p.id === id);

function planStatus(plan) {
  const pr = allProgress()[plan.id];
  const total = plan.days.length;
  const done = pr ? pr.done || {} : {};
  const doneCount = plan.days.filter((_, i) => done[i + 1]).length;
  const firstOpen = plan.days.findIndex((_, i) => !done[i + 1]) + 1;
  const lastActive = pr ? [pr.started, ...Object.values(done)].sort().pop() : "";
  return {
    started: !!pr, finished: !!(pr && pr.finished), finishedOn: pr && pr.finished,
    total, doneCount, done, lastActive,
    nextDay: firstOpen || total,
    pct: Math.round((doneCount / total) * 100),
  };
}
function startPlan(id) {
  const all = allProgress();
  all[id] = { started: todayISO(), done: {} };
  saveProgress(all);
}
function leavePlan(id) {
  const all = allProgress();
  delete all[id];
  saveProgress(all);
}
/* Marks a day done or not done; returns true when that finishes the plan. */
function setDayDone(id, n, on) {
  const plan = planById(id);
  const all = allProgress();
  const pr = all[id] || (all[id] = { started: todayISO(), done: {} });
  pr.done = pr.done || {};
  if (on) pr.done[n] = todayISO(); else delete pr.done[n];
  const allDone = plan.days.every((_, i) => pr.done[i + 1]);
  const justFinished = allDone && !pr.finished;
  if (allDone) pr.finished = pr.finished || todayISO(); else delete pr.finished;
  saveProgress(all);
  return justFinished;
}
/* Consecutive days (ending today or yesterday) with at least one day of a plan completed */
function streak() {
  const days = new Set();
  Object.values(allProgress()).forEach(pr => Object.values(pr.done || {}).forEach(d => days.add(d)));
  const d = new Date(todayISO() + "T12:00:00");
  if (!days.has(todayISO())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const checkIcon = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`;
const planCover = (plan, cls = "") => plan.image
  ? `<img class="${cls}" src="${esc(plan.image)}" alt="" loading="lazy">`
  : `<div class="${cls} cover-fallback"><span>${esc(plan.title)}</span></div>`;

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

function topbar({ title, back } = {}) {
  if (back) {
    $top.innerHTML = `<button class="back" onclick="history.length > 1 ? history.back() : location.hash='${back}'" aria-label="Back">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m15 6-6 6 6 6"/></svg>Back</button>
      <div class="title">${esc(title || "")}</div>`;
  } else {
    $top.innerHTML = `<a href="#/home" aria-label="Home"><img src="assets/logo-white.png" alt="Hope Community Church"></a><div class="spacer"></div>
      <a class="icon-btn" href="#/search" aria-label="Search">${ico.search}</a>
      <a class="icon-btn" href="#/me" aria-label="My Hope">${ico.me}</a>
      ${ext(state.app.church.website, `<span class="icon-btn" title="Website"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></span>`, "", "Church website")}`;
  }
}

/* ---------- views ---------- */
const views = {};

views.home = () => {
  const { church, announcements, currentSeries } = state.app;
  const today = todayISO();
  const active = announcements.filter(a => !a.showUntil || a.showUntil >= today);
  // Devotional card: continue the most recent plan in progress, or feature a plan to start
  const inProgress = state.plans.map(p => ({ plan: p, st: planStatus(p) }))
    .filter(x => x.st.started && !x.st.finished)
    .sort((a, b) => b.st.lastActive.localeCompare(a.st.lastActive))[0];
  const featured = state.plans.find(p => !planStatus(p).started) || null;
  topbar();
  return `${liveBanner()}
  <section class="hero" style="background-image:url('assets/hero-worship.jpg');background-position:62% center">
    <p class="big">Welcome</p>
    <p class="sub">Sunday, Together</p>
    <p class="times">Service times | ${church.serviceTimes.map(t => t.replace(":00", "").replace(" AM", "")).join(", ")} AM</p>
    <div class="btn-row">
      <a href="#/watch" class="btn btn-red">Watch a message</a>
      <a href="#/devotionals" class="btn btn-ghost">Devotional</a>
    </div>
  </section>

  <section class="section" style="padding-top:8px">
    <div class="quick">
      <a href="#/watch"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg></span>Sermons</a>
      <a href="#/devotionals"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 5.5C4 4.5 7.5 4 12 6c4.5-2 8-1.5 10-.5V19c-2-1-5.5-1.5-10 .5-4.5-2-8-1.5-10-.5z"/><path d="M12 6v13.5"/></svg></span>Devotional</a>
      <a href="#/give"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/></svg></span>Give</a>
    </div>
  </section>
  ${whatsNewBanner()}
  ${installTip()}

  ${active.length ? `<section class="section"><div class="section-head"><h2>What's Happening</h2></div><div class="stack">
    ${active.map(a => `<div class="card card-pad announce"><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p>${a.link ? ext(a.link, esc(a.linkLabel || "Learn more") + " →") : ""}</div>`).join("")}
  </div></section>` : ""}

  ${verseCard()}

  ${inProgress ? `<section class="section"><div class="section-head"><h2>Continue Your Plan</h2><a href="#/devotionals">My plans</a></div>
    <a class="plan-card" href="#/plans/${esc(inProgress.plan.id)}/${inProgress.st.nextDay}">
      ${planCover(inProgress.plan, "pc-img")}
      <div class="pc-body">
        <span class="when">Day ${inProgress.st.nextDay} of ${inProgress.st.total}</span>
        <strong>${esc(inProgress.plan.title)}</strong>
        <small>${esc(inProgress.plan.days[inProgress.st.nextDay - 1].title)}</small>
        <div class="bar light"><span style="width:${inProgress.st.pct}%"></span></div>
        <span class="go">Continue →</span>
      </div>
    </a></section>`
  : featured ? `<section class="section"><div class="section-head"><h2>Start a Devotional Plan</h2><a href="#/devotionals/find">All plans</a></div>
    <a class="series-feature" href="#/plans/${esc(featured.id)}">
      ${planCover(featured)}
      <div class="ov"><div><span>${featured.days.length}-day plan</span><strong>${esc(featured.title)}</strong></div><span class="play"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="margin:0"><path d="m9 5 7 7-7 7"/></svg></span></div>
    </a></section>` : ""}

  ${latestMessageCard()}

  ${thisWeekStrip()}

  <section class="section"><div class="section-head"><h2>Current Series</h2><a href="#/watch">All messages</a></div>
    <a class="series-feature" href="#/watch/current">
      <img src="${esc(currentSeries.image)}" alt="${esc(currentSeries.title)}">
      <div class="ov"><div><span>Now playing</span><strong>${esc(currentSeries.title)}</strong></div>${playIcon}</div>
    </a>
  </section>

  ${inviteCard()}

  <section class="section"><div class="section-head"><h2>Hope for Every Home</h2></div>
    <div class="info-grid">
      <div class="card"><strong>Sundays</strong><span>${church.serviceTimes.join(" · ")}</span></div>
      <div class="card"><strong>Online</strong><span>${esc(church.onlineService)}</span></div>
      <a class="card" href="${esc(church.mapsUrl)}" target="_blank" rel="noopener" style="grid-column:1/-1"><strong>Location</strong><span>${esc(church.address)}<br><small class="muted">${esc(church.addressNote)} · Get directions →</small></span></a>
    </div>
  </section>
  ${footer()}`;
};

/* ---------- Messages ----------
   #/watch                Latest / Live, search, browse by theme, series
   #/watch/live           Live tab
   #/watch/theme/<slug>   Every message with a theme
   #/watch/m/<videoId>    One message
   #/watch/current        Current series
   #/watch/series-<n>     A past series */
const slug = s => String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const thumb = id => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
const videoIdOf = v => { const m = String(v || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(String(v || "").trim()) ? String(v).trim() : ""; };
const shortDate = iso => iso ? new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

/* Joins messages, series and themes together once per load. */
function sermonIndex() {
  if (state.sermons) return state.sermons;
  const { currentSeries, series = [] } = state.app;
  const themeList = (state.themes.themes || []).filter(t => t && t.name);
  const canon = new Map(themeList.map(t => [t.name.toLowerCase(), t.name]));
  const norm = n => canon.get(String(n).trim().toLowerCase()) || String(n).trim();

  const allSeries = [{ ...currentSeries, href: "#/watch/current", current: true },
    ...series.map((s, i) => ({ ...s, href: `#/watch/series-${i}` }))].filter(s => s.title);
  const seriesByTitle = new Map(allSeries.map(s => [s.title, s]));

  const extra = new Map(), talk = new Map();
  for (const m of state.themes.messages || []) {
    const id = videoIdOf(m.video);
    if (id) extra.set(id, [...(extra.get(id) || []), ...(m.themes || [])]);
    if (id && m.discussion) talk.set(id, m.discussion);
  }

  const messages = state.messages.map(m => {
    const s = seriesByTitle.get(m.series);
    const themes = [...new Set([...(s?.themes || []), ...(extra.get(m.id) || [])].map(norm).filter(Boolean))];
    return { ...m, seriesObj: s, themes, discussion: talk.get(m.id) || "" };
  });
  for (const s of allSeries) {
    s.messages = messages.filter(m => m.series === s.title);
    s.cover = s.image || (s.messages.length ? thumb(s.messages[s.messages.length - 1].id) : "");
    s.themes = (s.themes || []).map(norm);
  }

  // Themes from the editor first (in its order), then any typed only on a series or message.
  const names = [...themeList.map(t => t.name)];
  for (const n of [...allSeries.flatMap(s => s.themes), ...messages.flatMap(m => m.themes)]) if (!names.includes(n)) names.push(n);
  const themes = names.map(name => {
    const t = themeList.find(x => x.name === name) || { name };
    const ms = messages.filter(m => m.themes.includes(name));
    const ss = allSeries.filter(s => s.themes.includes(name));
    return { ...t, slug: slug(name), messages: ms, series: ss, count: ms.length || ss.length };
  }).filter(t => t.count);

  return (state.sermons = { messages, series: allSeries, themes, byId: new Map(messages.map(m => [m.id, m])) });
}

const msgRow = m => `<a class="msg-row" href="#/watch/m/${esc(m.id)}">
  <span class="mr-img"><img src="${thumb(m.id)}" alt="" loading="lazy"></span>
  <span class="mr-txt"><strong>${esc(m.title)}</strong><small>${esc([m.series, shortDate(m.date)].filter(Boolean).join(" · "))}</small></span></a>`;
const msgList = list => list.length ? `<div class="msg-list">${list.map(msgRow).join("")}</div>` : "";
const themeChips = (names, cls = "") => names.length ? `<div class="chips ${cls}">${names.map(n => `<a class="chip" href="#/watch/theme/${slug(n)}">${esc(n)}</a>`).join("")}</div>` : "";

views.watch = (sub, sub2) => {
  const { youtube } = state.app;
  const idx = sermonIndex();

  if (sub === "theme") return themePage(idx, sub2);
  if (sub === "m") return messagePage(idx, sub2);
  if (sub === "current" || (sub && sub.startsWith("series-"))) {
    const s = sub === "current" ? idx.series.find(x => x.current) : idx.series.find(x => x.href === `#/watch/${sub}`);
    if (!s) { location.hash = "#/watch"; return ""; }
    return seriesPage(idx, s);
  }

  const tab = sub === "live" ? "live" : "latest";
  topbar();
  const current = idx.series.find(s => s.current);
  return `
  <section class="section" style="padding-bottom:14px"><p class="eyebrow">Messages</p><h1 style="font-size:28px;text-transform:uppercase">Watch &amp; Listen</h1></section>
  <div class="seg" role="tablist">
    <button class="${tab === "latest" ? "on" : ""}" onclick="location.hash='#/watch'">Latest message</button>
    <button class="${tab === "live" ? "on" : ""}" onclick="location.hash='#/watch/live'">Live</button>
  </div>
  <section class="section">
    <div class="card">
      ${tab === "live" ? liveCard(youtube)
        : iframe(yt(`videoseries?list=${uploadsList()}&rel=0`), "Latest messages")
          + `<div class="video-cap"><h3>Latest from Hope</h3><p class="muted">The newest message plays first</p></div>`}
    </div>
  </section>

  ${tab === "live" ? sundayNotes() : ""}
  <section class="section" style="padding-top:0">
    <label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input type="search" id="msgSearch" placeholder="Search messages or topics" oninput="searchMessages(this.value)" autocomplete="off"></label>
    <div id="msgResults"></div>
  </section>

  <div id="msgBrowse">
  ${idx.themes.length ? `<section class="section"><div class="section-head"><h2>Browse by Theme</h2></div>
    <div class="theme-grid">${idx.themes.map(t => `<a href="#/watch/theme/${t.slug}"><strong>${esc(t.name)}</strong><span>${t.messages.length ? `${t.messages.length} message${t.messages.length === 1 ? "" : "s"}` : `${t.series.length} series`}</span></a>`).join("")}</div></section>` : ""}

  ${current ? `<section class="section"><div class="section-head"><h2>Current Series</h2></div>
    <a class="series-feature" href="#/watch/current"><img src="${esc(current.cover)}" alt=""><div class="ov"><div><span>${esc(current.subtitle || "")}</span><strong>${esc(current.title)}</strong></div>${playIcon}</div></a>
  </section>` : ""}
  ${seriesGrid(idx.series.filter(s => !s.current))}
  </div>
  ${footer()}`;
};

window.searchMessages = q => {
  const idx = sermonIndex();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const box = document.getElementById("msgResults");
  document.getElementById("msgBrowse").hidden = !!words.length;
  if (!words.length) { box.innerHTML = ""; return; }
  const hay = m => [m.title, m.ref, m.series, m.speaker, m.summary, ...m.themes].join(" ").toLowerCase();
  const phrase = words.join(" ");
  const rank = m => (`${m.title} ${m.ref}`.toLowerCase().includes(phrase) ? 0 : hay(m).includes(phrase) ? 1 : 2);
  const found = idx.messages.filter(m => words.every(w => hay(m).includes(w))).sort((a, b) => rank(a) - rank(b));
  const themes = idx.themes.filter(t => words.every(w => t.name.toLowerCase().includes(w)));
  box.innerHTML = (themes.length ? themeChips(themes.map(t => t.name), "results") : "")
    + (found.length ? `<p class="muted" style="margin:14px 2px 8px;font-size:13px">${found.length} message${found.length === 1 ? "" : "s"}</p>${msgList(found.slice(0, 60))}`
      : `<div class="empty" style="margin-top:14px"><h3>No messages found</h3><p class="muted">Try another word, like "anxiety", "marriage" or "John".</p></div>`);
};

function themePage(idx, s) {
  const t = idx.themes.find(x => x.slug === s);
  if (!t) { location.hash = "#/watch"; return ""; }
  topbar({ title: "Theme", back: "#/watch" });
  // Messages from series that carry the theme but whose videos aren't listed still show as series.
  const loneSeries = t.series.filter(x => !x.messages.length);
  return `<section class="section" style="padding-bottom:8px"><p class="eyebrow">Theme</p><h1 style="font-size:28px">${esc(t.name)}</h1>
      ${t.description ? `<p class="muted" style="margin-top:6px">${esc(t.description)}</p>` : ""}</section>
    ${t.series.length ? `<section class="section" style="padding-top:8px"><div class="section-head"><h2>Series</h2></div>
      <div class="series-row">${t.series.map(x => `<a href="${x.href}"><img src="${esc(x.cover)}" alt="" loading="lazy"><span>${esc(x.title)}</span></a>`).join("")}</div></section>` : ""}
    ${t.messages.length ? `<section class="section"><div class="section-head"><h2>${t.messages.length} Message${t.messages.length === 1 ? "" : "s"}</h2></div>${msgList(t.messages)}</section>` : ""}
    ${!t.messages.length && loneSeries.length ? `<p class="muted" style="padding:0 18px">Open a series above to watch its messages.</p>` : ""}
    ${footer()}`;
}

function messagePage(idx, id) {
  const m = idx.byId.get(id);
  if (!m) {
    // Not in the list (older than the feed): still play it.
    topbar({ title: "Message", back: "#/watch" });
    return `${iframe(yt(`${encodeURIComponent(id)}?rel=0`), "Message")}${footer()}`;
  }
  const s = m.seriesObj;
  const more = (s?.messages || []).filter(x => x.id !== m.id);
  topbar({ title: s?.title || "Message", back: s?.href || "#/watch" });
  return `${iframe(yt(`${encodeURIComponent(m.id)}?rel=0`), m.title)}
    <article class="msg-detail">
      <p class="eyebrow">${esc([s?.title, shortDate(m.date)].filter(Boolean).join(" · "))}</p>
      <h1>${esc(m.title)}</h1>
      ${m.speaker || m.ref ? `<p class="muted msg-meta">${[m.speaker && esc(m.speaker), m.ref && scriptureLinks(m.ref)].filter(Boolean).join(" · ")}</p>` : ""}
      ${m.summary ? `<p class="msg-sum">${esc(m.summary)}</p>` : ""}
      ${themeChips(m.themes)}
      <p style="margin-top:14px;font-size:14px;font-weight:600">${ext("https://www.youtube.com/watch?v=" + encodeURIComponent(m.id), "Watch on YouTube →")}</p>
      ${messageExtras(m)}
    </article>
    ${more.length ? `<section class="section"><div class="section-head"><h2>More from ${esc(s.title)}</h2>${s.href ? `<a href="${s.href}">Series</a>` : ""}</div>${msgList(more)}</section>` : ""}
    ${footer()}`;
}

function seriesPage(idx, s) {
  topbar({ title: s.title, back: "#/watch" });
  const list = s.playlistId || uploadsList();
  return `${iframe(yt(`videoseries?list=${encodeURIComponent(list)}&rel=0`), s.title)}
    <article class="msg-detail">
      ${s.current ? `<p class="eyebrow">Current series</p>` : ""}
      <h1>${esc(s.title)}</h1>
      ${s.subtitle ? `<p class="muted">${esc(s.subtitle)}</p>` : ""}
      ${themeChips(s.themes)}
      ${s.playlistId ? `<p style="margin-top:14px;font-size:14px;font-weight:600">${ext("https://www.youtube.com/playlist?list=" + encodeURIComponent(s.playlistId), "Open in YouTube →")}</p>` : ""}
    </article>
    ${s.messages.length ? `<section class="section"><div class="section-head"><h2>${s.messages.length} Message${s.messages.length === 1 ? "" : "s"}</h2></div>${msgList(s.messages)}</section>` : ""}
    ${seriesGrid(idx.series.filter(x => x !== s && !x.current))}
    ${footer()}`;
}

/* Live stream: Sundays 10:00 AM Central. YouTube's live embed shows "unavailable"
   when we're not streaming, so outside the window we show a countdown instead. */
function centralNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Chicago" }));
}
function liveWindow() {
  const now = centralNow();
  const mins = now.getHours() * 60 + now.getMinutes();
  const isLive = now.getDay() === 0 && mins >= 9 * 60 + 50 && mins <= 11 * 60 + 15;
  const next = new Date(now); next.setHours(10, 0, 0, 0);
  next.setDate(now.getDate() + ((7 - now.getDay()) % 7));
  if (next <= now) next.setDate(next.getDate() + 7);
  return { isLive, msLeft: next - now };
}
function liveCard(youtube) {
  const { isLive, msLeft } = liveWindow();
  if (isLive) {
    return iframe(`https://www.youtube.com/embed/live_stream?channel=${youtube.channelId}&autoplay=1`, "Hope Community Church live")
      + `<div class="video-cap"><span class="live-pill">Live now</span><h3 style="margin-top:8px">Sunday Service</h3><p style="margin-top:10px">${ext(youtube.liveUrl, "Having trouble? Watch on YouTube →")}</p></div>`;
  }
  const d = Math.floor(msLeft / 864e5), h = Math.floor(msLeft / 36e5) % 24, m = Math.floor(msLeft / 6e4) % 60;
  const unit = (n, l) => `<div><strong style="display:block;font-size:30px;color:var(--white);line-height:1">${n}</strong><span style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.8">${l}</span></div>`;
  return `<div style="background:var(--slate) url('assets/sunday.jpg') center 30%/cover;position:relative">
      <div style="background:rgba(46,55,58,.82);padding:28px 18px;text-align:center;color:#fff">
        <p class="eyebrow" style="color:#ffb3ba">Next live stream</p>
        <div style="display:flex;justify-content:center;gap:28px;margin:10px 0 4px">${unit(d, "days")}${unit(h, "hours")}${unit(m, "min")}</div>
      </div></div>
    <div class="video-cap"><h3>Sundays at 10:00 AM</h3><p class="muted">Join us online from anywhere. The stream starts here when we go live.</p>
      <p style="margin-top:12px">${ext(youtube.liveUrl, "Watch on YouTube", "btn btn-red")}</p></div>`;
}

function seriesGrid(series) {
  if (!series.length) return "";
  return `<section class="section"><div class="section-head"><h2>Past Series</h2></div>
    <div class="series-grid">${series.map(s => `<a href="${s.href}"><img src="${esc(s.cover || s.image || "")}" alt="" loading="lazy">${esc(s.title)}</a>`).join("")}</div></section>`;
}

/* ---------- Devotional plans ----------
   #/devotionals            My Plans (or Find Plans if none started)
   #/devotionals/find       Find Plans
   #/devotionals/completed  Completed
   #/plans/<id>             Plan overview
   #/plans/<id>/<day>       One day of a plan */
views.devotionals = (tab) => {
  topbar();
  const statuses = state.plans.map(p => ({ plan: p, st: planStatus(p) }));
  const active = statuses.filter(x => x.st.started && !x.st.finished).sort((a, b) => b.st.lastActive.localeCompare(a.st.lastActive));
  const finished = statuses.filter(x => x.st.finished).sort((a, b) => b.st.finishedOn.localeCompare(a.st.finishedOn));
  if (!["mine", "find", "completed"].includes(tab)) tab = active.length ? "mine" : "find";
  const daysRead = statuses.reduce((n, x) => n + x.st.doneCount, 0);
  const s = streak();

  let body = "";
  if (tab === "mine") {
    body = active.length ? `<div class="stack">${active.map(({ plan, st }) => `
      <a class="plan-card" href="#/plans/${esc(plan.id)}/${st.nextDay}">
        ${planCover(plan, "pc-img")}
        <div class="pc-body">
          <span class="when">Day ${st.nextDay} of ${st.total}</span>
          <strong>${esc(plan.title)}</strong>
          <div class="bar light"><span style="width:${st.pct}%"></span></div>
          <span class="go">Continue →</span>
        </div>
      </a>`).join("")}</div>`
      : `<div class="card card-pad empty"><h3>You haven't started a plan yet</h3>
          <p class="muted">Pick a plan and spend a few minutes a day in God's Word.</p>
          <a class="btn btn-red" href="#/devotionals/find">Find a plan</a></div>`;
  } else if (tab === "find") {
    body = state.plans.length ? `
      <label class="search" style="margin:0 0 14px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7b8588" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
        <input type="search" placeholder="Search plans" oninput="filterPlans(this.value)"></label>
      <div class="find-grid" id="planGrid">${statuses.map(({ plan, st }) => `
        <a class="find-card" href="#/plans/${esc(plan.id)}" data-q="${esc((plan.title + " " + (plan.subtitle || "") + " " + (plan.description || "") + " " + plan.days.map(d => [d.title, d.subtitle, d.scriptureRef, d.truth].filter(Boolean).join(" ")).join(" ")).toLowerCase())}">
          <div class="fc-img">${planCover(plan)}${st.finished ? `<span class="badge done">✓ Completed</span>` : st.started ? `<span class="badge">In progress</span>` : ""}</div>
          <strong>${esc(plan.title)}</strong>
          <small>${st.total} day${st.total === 1 ? "" : "s"}${plan.subtitle ? " · " + esc(plan.subtitle) : ""}</small>
        </a>`).join("")}</div>
      <div class="card card-pad" id="planNone" style="display:none"><p class="muted" style="margin:0">No plans match your search.</p></div>`
      : `<div class="card card-pad empty"><h3>New plans are coming soon</h3><p class="muted" style="margin:0">Check back soon for devotional plans from the Hope team.</p></div>`;
  } else {
    body = finished.length ? `<div class="list">${finished.map(({ plan, st }) => `
      <a href="#/plans/${esc(plan.id)}">
        <span class="check on">${checkIcon}</span>
        <span class="txt"><span class="when">Finished ${fmtDate(st.finishedOn, { month: "short", day: "numeric", year: "numeric" })}</span><strong>${esc(plan.title)}</strong><small>${st.total} day${st.total === 1 ? "" : "s"}</small></span>${chev}
      </a>`).join("")}</div>`
      : `<div class="card card-pad empty"><h3>No finished plans yet</h3><p class="muted" style="margin:0">Plans you finish will show up here.</p></div>`;
  }

  return `
  <section class="section" style="padding-bottom:14px"><p class="eyebrow">Devotionals</p><h1 style="font-size:28px;text-transform:uppercase">Devotional Plans</h1>
    <p class="muted" style="margin:6px 0 0;font-size:14px">A few minutes in God's Word each day, from the Hope team.</p></section>
  ${daysRead ? `<section class="section" style="padding-top:0;padding-bottom:14px">
    <div class="progress-card"><div class="pc-top">
      <div><strong>${daysRead}</strong> day${daysRead === 1 ? "" : "s"} read · <strong>${finished.length}</strong> plan${finished.length === 1 ? "" : "s"} finished</div>
      ${s ? `<span class="streak">${s}-day streak</span>` : ""}</div>
      <small>Your progress is saved on this device.</small></div></section>` : ""}
  <div class="seg" role="tablist" style="margin-bottom:16px">
    <button class="${tab === "mine" ? "on" : ""}" onclick="location.hash='#/devotionals/mine'">My Plans${active.length ? ` (${active.length})` : ""}</button>
    <button class="${tab === "find" ? "on" : ""}" onclick="location.hash='#/devotionals/find'">Find Plans</button>
    <button class="${tab === "completed" ? "on" : ""}" onclick="location.hash='#/devotionals/completed'">Completed${finished.length ? ` (${finished.length})` : ""}</button>
  </div>
  <section class="section" style="padding-top:0">${body}</section>
  ${footer()}`;
};

window.filterPlans = q => {
  q = q.trim().toLowerCase();
  let shown = 0;
  document.querySelectorAll("#planGrid .find-card").forEach(a => { const ok = !q || a.dataset.q.includes(q); a.style.display = ok ? "" : "none"; if (ok) shown++; });
  document.getElementById("planNone").style.display = shown ? "none" : "";
};

views.plans = (id, dayStr) => {
  const plan = planById(id);
  if (!plan) { location.hash = "#/devotionals/find"; return ""; }
  const st = planStatus(plan);
  const n = parseInt(dayStr, 10);
  if (n >= 1 && n <= plan.days.length) return planDay(plan, n, st);

  topbar({ title: "Devotional Plan", back: "#/devotionals" });
  const action = st.finished
    ? `<div class="done-banner"><span class="check on">${checkIcon}</span><div><strong>Plan completed</strong><small>Finished ${fmtDate(st.finishedOn, { month: "long", day: "numeric", year: "numeric" })}</small></div></div>
       ${plan.closing ? `<div class="closing" style="margin-top:14px">${rich(plan.closing)}</div>` : ""}
       <button class="btn btn-outline btn-block" style="margin-top:12px" onclick="restartPlan('${esc(plan.id)}')">Start over</button>`
    : st.started
      ? `<div class="bar"><span style="width:${st.pct}%"></span></div><p class="muted" style="margin:6px 0 14px;font-size:13px">${st.doneCount} of ${st.total} days completed</p>
         <a class="btn btn-red btn-block" href="#/plans/${esc(plan.id)}/${st.nextDay}">Continue · Day ${st.nextDay}</a>
         <button class="link-btn" onclick="openReminder('${esc(plan.id)}')">${ico.cal} Set a daily reminder</button>`
      : `<button class="btn btn-red btn-block" onclick="beginPlan('${esc(plan.id)}')">Start plan</button>`;
  return `
  <div class="plan-hero">${planCover(plan)}</div>
  <section class="section" style="padding-top:20px">
    <p class="eyebrow">${st.total} day${st.total === 1 ? "" : "s"}${plan.author ? " · " + esc(plan.author) : ""}</p>
    <h1 style="font-size:28px;line-height:1.15">${esc(plan.title)}</h1>
    ${plan.subtitle ? `<p class="muted" style="margin:6px 0 0">${esc(plan.subtitle)}</p>` : ""}
    <div style="margin-top:18px">${action}</div>
    ${plan.description ? `<div class="plan-desc">${paras(plan.description)}</div>` : ""}
  </section>
  <section class="section"><div class="section-head"><h2>Days</h2></div><div class="list">
    ${plan.days.map((d, i) => `<a href="#/plans/${esc(plan.id)}/${i + 1}">
      <span class="check ${st.done[i + 1] ? "on" : ""}">${checkIcon}</span>
      <span class="txt"><span class="when">Day ${i + 1}</span><strong>${esc(d.title)}</strong>${d.scriptureRef ? `<small>${esc(d.scriptureRef)}</small>` : ""}</span>${chev}</a>`).join("")}
  </div></section>
  <section class="section"><div class="btn-row">
    <button class="btn btn-outline" onclick="sharePlan('${esc(plan.id)}')">Share plan</button>
    ${st.started && !st.finished ? `<button class="btn btn-outline" style="border-color:#c9c4b8;color:var(--muted)" onclick="quitPlan('${esc(plan.id)}')">Leave plan</button>` : ""}
  </div></section>
  ${footer()}`;
};

function planDay(plan, n, st) {
  const d = plan.days[n - 1];
  const done = !!st.done[n];
  topbar({ title: plan.title, back: `#/plans/${plan.id}` });
  return `<article class="reader">
    <div class="date">Day ${n} of ${plan.days.length} · ${esc(plan.title)}</div>
    <div class="bar" style="margin:10px 0 4px"><span style="width:${st.pct}%"></span></div>
    ${readerTools(plan, n)}
    <h1>${esc(d.title)}</h1>
    ${d.subtitle ? `<p class="day-sub">${esc(d.subtitle)}</p>` : ""}
    ${d.scriptureRef ? `<div class="reading"><span>Scripture reading</span>${scriptureLinks(d.scriptureRef)}</div>` : ""}
    ${d.scripture ? `<blockquote class="verse"><p>“${esc(d.scripture)}”</p><cite>${esc(d.scriptureRef || "")}</cite></blockquote>` : ""}
    ${d.truth ? `<blockquote class="verse truth"><cite>Today's Truth</cite><p>${esc(d.truth)}</p></blockquote>` : ""}
    <div class="body">${paras(d.body || "")}</div>
    ${d.reflection ? `<div class="box rich"><h3>Reflect and Respond</h3>${rich(d.reflection)}</div>` : ""}
    ${d.action ? `<div class="box rich action"><h3>Today's Action</h3>${rich(d.action)}</div>` : ""}
    ${d.prayer ? `<div class="box rich"><h3>Prayer</h3>${rich(d.prayer)}</div>` : ""}
    ${n === plan.days.length && plan.closing ? `<div class="closing"><h3>Closing</h3>${rich(plan.closing)}</div>` : ""}
    ${dayResponse(plan, n)}
    <button class="complete-btn ${done ? "on" : ""}" id="completeBtn" onclick="toggleDay('${esc(plan.id)}', ${n})">
      <span class="ring">${checkIcon}</span><span class="lbl">${done ? `Day ${n} completed` : `Complete day ${n}`}</span>
    </button>
    <div style="display:flex;justify-content:space-between;gap:10px;margin-top:20px;font-weight:600;font-size:14px">
      <span>${n > 1 ? `<a href="#/plans/${esc(plan.id)}/${n - 1}">← Day ${n - 1}</a>` : ""}</span>
      <span>${n < plan.days.length ? `<a href="#/plans/${esc(plan.id)}/${n + 1}" id="nextDay">Day ${n + 1} →</a>` : `<a href="#/plans/${esc(plan.id)}">Plan overview →</a>`}</span>
    </div>
  </article>${footer()}`;
}

window.beginPlan = id => { startPlan(id); location.hash = `#/plans/${id}/1`; };
window.restartPlan = id => { if (confirm("Start this plan over? Your checkmarks for this plan will be cleared.")) { startPlan(id); location.hash = `#/plans/${id}/1`; } };
window.quitPlan = id => { if (confirm("Leave this plan? Your progress in it will be cleared.")) { leavePlan(id); location.hash = "#/devotionals"; } };

window.toggleDay = (id, n) => {
  const plan = planById(id);
  const on = !planStatus(plan).done[n];
  const finishedNow = setDayDone(id, n, on);
  const btn = document.getElementById("completeBtn");
  if (btn) {
    btn.classList.toggle("on", on);
    btn.querySelector(".lbl").textContent = on ? `Day ${n} completed` : `Complete day ${n}`;
  }
  const st = planStatus(plan);
  const bar = document.querySelector(".reader .bar span");
  if (bar) bar.style.width = st.pct + "%";
  if (!on) return;
  if (finishedNow) {
    toast(`You finished ${plan.title}! Well done.`);
    setTimeout(() => { location.hash = `#/plans/${id}`; }, 1400);
  } else {
    const s = streak();
    toast(`Day ${n} done · ${st.doneCount} of ${st.total}${s > 1 ? ` · ${s}-day streak` : ""}`);
  }
};

window.sharePlan = async id => {
  const p = planById(id);
  const url = location.href.split("#")[0] + "#/plans/" + id;
  const text = `${p.title}: a ${p.days.length}-day devotional plan from Hope Community Church`;
  try {
    if (navigator.share) await navigator.share({ title: p.title, text, url });
    else { await navigator.clipboard.writeText(`${text}\n${url}`); toast("Link copied"); }
  } catch { /* user cancelled */ }
};

views.connect = (sub) => {
  const { groups, nextSteps, staff, values, church } = state.app;
  if (sub === "kids") {
    topbar({ title: "Hope Kids", back: "#/connect" });
    return `<div class="tile" style="background-image:url('assets/kids.jpg');border-radius:0"><div><h3>We love our kids</h3><p>Infants through 6th grade, every service.</p></div></div>
    <section class="section stack">
      <div class="card card-pad"><p class="eyebrow">Your first visit</p><p style="margin:0">Arrive about 20 minutes early. Look for the Hope Kids flag banners and the “Check-in Here” signs in the Kids Building (Building H). A volunteer will walk your child to their room, and you'll pick them up there after service.</p></div>
      <div class="card card-pad"><p class="eyebrow">Safety</p><p style="margin:0">Every volunteer is background checked, and the kids' hallway is monitored by security personnel and cameras.</p></div>
      <div class="card card-pad"><p class="eyebrow">Mother's Room</p><p style="margin:0">A private space for moms with infants, with the service streamed live. A Dream Team member can point you there.</p></div>
      <div class="list">
        ${ext("https://hccmidland.com/hopekids/", `<span class="txt"><strong>More about Hope Kids</strong></span>${chev}`)}
        ${ext("https://hccmidland.com/hopemdo/", `<span class="txt"><strong>Hope Mother's Day Out</strong><small>Tue & Thu · 9 AM–2 PM · ages 2–4</small></span>${chev}`)}
        ${ext("https://hccmidland.com/students/", `<span class="txt"><strong>Hope Students (7th–12th)</strong><small>Wednesdays at 7 PM</small></span>${chev}`)}
      </div>
    </section>${footer()}`;
  }
  if (sub === "card") return connectCard();
  topbar();
  return `
  <section class="section" style="padding-bottom:14px"><p class="eyebrow">Get connected</p><h1 style="font-size:28px;text-transform:uppercase">There's a place for you</h1></section>
  ${connectTop()}
  <section class="section" style="padding-top:4px"><div class="section-head"><h2>Next Steps</h2></div>
    <p class="muted" style="margin:-6px 0 14px;font-size:14px">Whether you've followed Jesus for 55 years or 5 minutes, everyone has a next step.</p>
    <div class="step-cards">
    ${nextSteps.map((n, i) => ext(n.link, `<span class="num">${i + 1}</span><span class="txt"><strong>${esc(n.name)}</strong><small>${esc(n.detail)}</small></span>${chev}`, "step-card")).join("")}
  </div></section>
  <section class="section"><div class="section-head"><h2>Groups</h2></div>
    <p class="muted" style="margin:-6px 0 14px;font-size:14px">Life is better together. Find your people.</p>
    <div class="group-cards">
    ${groups.map(g => ext(g.link, `<span class="when-pill">${esc(g.when)}</span><strong>${esc(g.name)}</strong><small>${esc(g.detail)}</small><span class="go">Learn more →</span>`, "group-card")).join("")}
  </div></section>
  <section class="section"><div class="section-head"><h2>Ministries</h2></div><div class="series-grid">
    <a class="tile" href="#/connect/kids" style="background-image:url('assets/kids.jpg');min-height:0"><div style="min-height:120px"><h3 style="font-size:17px">Hope Kids</h3></div></a>
    <a class="tile" href="https://hccmidland.com/students/" target="_blank" rel="noopener" style="background-image:url('assets/groups.jpg');min-height:0"><div style="min-height:120px"><h3 style="font-size:17px">Students</h3></div></a>
  </div></section>
  ${teamAndValues()}
  <section class="section"><div class="list">
    <a href="#/prayer"><span class="txt"><strong>Prayer request</strong><small>Let us pray with you</small></span>${chev}</a>
    <a href="#/events"><span class="txt"><strong>Calendar</strong><small>What's happening this week</small></span>${chev}</a>
    ${ext("https://hccmidland.com/contact-us/", `<span class="txt"><strong>Contact us</strong><small>Questions for the church office</small></span>${chev}`)}
  </div></section>
  ${footer()}`;
};

views.give = () => {
  const g = state.app.giving;
  topbar();
  return `
  <section class="give-hero">
    <p class="eyebrow" style="color:#ffb3ba">Your faith in action</p>
    <h1>Give</h1>
    <blockquote>“${esc(g.verse)}”<cite>${esc(g.verseRef)}</cite></blockquote>
    ${ext(g.onlineUrl, "Give online", "btn btn-red")}
  </section>
  <section class="section"><div class="section-head"><h2>Ways to Give</h2></div><div class="list">
    ${ext(g.onlineUrl, `<span class="txt"><strong>Online</strong><small>Secure giving through Church Center</small></span>${chev}`)}
    <a href="sms:${esc(g.textNumberRaw)}"><span class="txt"><strong>Text to give</strong><small>Text any amount to ${esc(g.textNumber)}</small></span>${chev}</a>
    <div class="row"><span class="txt"><strong>On Sundays</strong><small>Give during any of our services</small></span></div>
    <div class="row"><span class="txt"><strong>By mail</strong><small>${esc(g.mail)}</small></span></div>
  </div>
  <button class="link-btn" style="margin-top:12px" onclick="openGiveReminder()">${ico.cal} Set a giving reminder</button></section>
  <section class="section"><div class="card card-pad">
    <p class="eyebrow">Why do we give?</p>
    <p style="margin:0 0 10px">You can't outgive God! Giving is a privilege and a pleasure, and it's always proportional to our trust in Him. Your generosity helps more people hear the hope of Jesus, find healing and grow in their faith.</p>
    <p style="margin:0"><strong>What is tithing?</strong> Giving the first 10% of your income to the Lord, as an act of gratitude and trust (Malachi 3:10).</p>
  </div></section>
  ${footer()}`;
};

function footer() {
  const c = state.app.church;
  const ic = {
    fb: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8V6.5c0-.7.5-1 1-1h2V2h-3c-3 0-4 2-4 4.3V8H8v3.5h2V22h4V11.5h2.7L17 8z"/></svg>`,
    ig: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>`,
    yt: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 8.2a3 3 0 0 0-2-2C18.2 5.7 12 5.7 12 5.7s-6.2 0-8 .5a3 3 0 0 0-2 2A31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2 2c1.8.5 8 .5 8 .5s6.2 0 8-.5a3 3 0 0 0 2-2 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15.2V8.8l5.3 3.2z"/></svg>`,
  };
  return `<div class="footer-note">
    <div class="socials">${ext(c.facebook, ic.fb, "", "Facebook")}${ext(c.instagram, ic.ig, "", "Instagram")}${ext(c.youtube, ic.yt, "", "YouTube")}</div>
    <p>${esc(c.name)} · ${esc(c.address)}</p>
  </div>`;
}

/* ---------- router ---------- */
function route() {
  const [, name = "home", sub, sub2] = (location.hash || "#/home").split("/");
  const view = views[name] || views.home;
  if (typeof Speech !== "undefined") Speech.stop();
  closeSheet();
  const dec = x => (x ? decodeURIComponent(x) : undefined);
  const html = view(dec(sub), dec(sub2));
  if (html === "") return; // the view redirected
  $view.innerHTML = html;
  const tab = name === "plans" ? "devotionals" : ["prayer", "events"].includes(name) ? "connect" : ["me", "search", "new"].includes(name) ? "" : views[name] ? name : "home";
  document.querySelectorAll("#tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === tab));
  window.scrollTo(0, 0);
}

async function boot() {
  try {
    const get = f => fetch("content/" + f, { cache: "no-cache" }).then(r => r.json());
    const [app, updates, plans, messages, themes, events, verses] = await Promise.all([get("app.json"), get("updates.json"), get("plans.json").catch(() => []),
      get("messages.json").catch(() => []), get("themes.json").catch(() => ({})),
      get("events.json").catch(() => ({})), get("verses.json").catch(() => ({}))]);
    state.events = { weekly: (events && events.weekly) || [], events: (events && events.events) || [] };
    state.verses = (verses && verses.verses) || [];
    state.messages = Array.isArray(messages) ? messages : [];
    state.themes = themes && typeof themes === "object" ? themes : {};
    state.app = { ...app, ...updates }; state.plans = Array.isArray(plans) ? plans : [];
    state.app.announcements = state.app.announcements || [];
    state.app.series = state.app.series || [];
  } catch (e) {
    $view.innerHTML = `<div class="section"><div class="card card-pad"><h3>Can't load content</h3><p class="muted">Check your connection and try again.</p></div></div>`;
    console.error(e); return;
  }
  applySettings();
  window.addEventListener("hashchange", route);
  route();
}

boot();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
