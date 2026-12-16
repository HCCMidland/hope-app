/* Hope Community Church app
   Devotionals, announcements and sermon series are edited at /admin (Decap CMS).
   Church info (times, groups, staff, giving) lives in content/app.json. */

const state = { app: null, devos: [] };
const $view = document.getElementById("view");
const $top = document.getElementById("topbar");

/* ---------- helpers ---------- */
const esc = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paras = (s = "") => s.split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtDate = (iso, opts = { weekday: "long", month: "long", day: "numeric" }) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", opts);
const ext = (url, label, cls = "") => `<a href="${esc(url)}" target="_blank" rel="noopener" class="${cls}">${label}</a>`;
const chev = `<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m9 6 6 6-6 6"/></svg>`;
const playIcon = `<span class="play"><svg viewBox="0 0 24 24" fill="#fff"><path d="M6 4l14 8-14 8z"/></svg></span>`;
const yt = path => `https://www.youtube-nocookie.com/embed/${path}`;
const uploadsList = () => "UU" + state.app.youtube.channelId.slice(2);
const iframe = (src, title) => `<div class="video"><iframe src="${src}" title="${esc(title)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;

const readSet = () => new Set(JSON.parse(localStorage.getItem("hcc-read") || "[]"));
const markRead = id => { const s = readSet(); s.add(id); localStorage.setItem("hcc-read", JSON.stringify([...s])); };

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2200);
}

function publishedDevos() {
  const today = todayISO();
  return state.devos.filter(d => d.date <= today).sort((a, b) => b.date.localeCompare(a.date));
}

function topbar({ title, back } = {}) {
  if (back) {
    $top.innerHTML = `<button class="back" onclick="history.length > 1 ? history.back() : location.hash='${back}'" aria-label="Back">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m15 6-6 6 6 6"/></svg>Back</button>
      <div class="title">${esc(title || "")}</div>`;
  } else {
    $top.innerHTML = `<a href="#/home" aria-label="Home"><img src="assets/logo-white.png" alt="Hope Community Church"></a><div class="spacer"></div>
      ${ext(state.app.church.website, `<span class="icon-btn" title="Website"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg></span>`)}`;
  }
}

/* ---------- views ---------- */
const views = {};

views.home = () => {
  const { church, announcements, currentSeries } = state.app;
  const today = todayISO();
  const active = announcements.filter(a => !a.showUntil || a.showUntil >= today);
  const devo = publishedDevos()[0];
  topbar();
  return `
  <section class="hero" style="background-image:url('assets/hero.jpg');background-position:center 20%">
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

  ${active.length ? `<section class="section"><div class="section-head"><h2>What's Happening</h2></div><div class="stack">
    ${active.map(a => `<div class="card card-pad announce"><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p>${a.link ? ext(a.link, esc(a.linkLabel || "Learn more") + " →") : ""}</div>`).join("")}
  </div></section>` : ""}

  ${devo ? `<section class="section"><div class="section-head"><h2>Today's Devotional</h2><a href="#/devotionals">All</a></div>
    <a class="card dev-card" href="#/devotionals/${esc(devo.id)}">
      <div class="head"><p class="eyebrow">${fmtDate(devo.date)}</p><h3>${esc(devo.title)}</h3><div class="ref">${esc(devo.scriptureRef)}</div></div>
      <div class="body"><p>${esc(devo.body.split(/\n\s*\n/)[0]).slice(0, 180)}…</p><span class="more">Read devotional →</span></div>
    </a></section>` : ""}

  <section class="section"><div class="section-head"><h2>Current Series</h2><a href="#/watch">All messages</a></div>
    <a class="series-feature" href="#/watch/current">
      <img src="${esc(currentSeries.image)}" alt="${esc(currentSeries.title)}">
      <div class="ov"><div><span>Now playing</span><strong>${esc(currentSeries.title)}</strong></div>${playIcon}</div>
    </a>
  </section>

  <section class="section"><div class="section-head"><h2>Hope for Every Home</h2></div>
    <div class="info-grid">
      <div class="card"><strong>Sundays</strong><span>${church.serviceTimes.join(" · ")}</span></div>
      <div class="card"><strong>Online</strong><span>${esc(church.onlineService)}</span></div>
      <a class="card" href="${esc(church.mapsUrl)}" target="_blank" rel="noopener" style="grid-column:1/-1"><strong>Location</strong><span>${esc(church.address)}<br><small class="muted">${esc(church.addressNote)} · Get directions →</small></span></a>
    </div>
  </section>
  ${footer()}`;
};

views.watch = (sub) => {
  const { currentSeries, series, youtube } = state.app;
  if (sub === "current") {
    const list = currentSeries.playlistId || uploadsList();
    topbar({ title: currentSeries.title, back: "#/watch" });
    return `${iframe(yt(`videoseries?list=${list}&rel=0`), currentSeries.title)}
      <div class="video-cap card" style="border-radius:0"><h3>${esc(currentSeries.title)}</h3><p class="muted">${esc(currentSeries.subtitle || "")}</p></div>
      ${seriesGrid(series)}`;
  }
  if (sub && sub.startsWith("series-")) {
    const s = series[+sub.slice(7)];
    if (!s) return views.watch();
    topbar({ title: s.title, back: "#/watch" });
    return `${iframe(yt(`videoseries?list=${s.playlistId}&rel=0`), s.title)}
      <div class="video-cap card" style="border-radius:0"><h3>${esc(s.title)}</h3><p class="muted">Use the playlist button in the player to pick a message.</p>
      <p style="margin-top:10px">${ext("https://www.youtube.com/playlist?list=" + s.playlistId, "Open in YouTube →")}</p></div>
      ${seriesGrid(series)}`;
  }
  const tab = sub === "live" ? "live" : "latest";
  topbar();
  return `
  <section class="section" style="padding-bottom:14px"><p class="eyebrow">Messages</p><h1 style="font-size:28px;text-transform:uppercase">Watch &amp; Listen</h1></section>
  <div class="seg" role="tablist">
    <button class="${tab === "latest" ? "on" : ""}" onclick="location.hash='#/watch'">Latest messages</button>
    <button class="${tab === "live" ? "on" : ""}" onclick="location.hash='#/watch/live'">Live</button>
  </div>
  <section class="section">
    <div class="card">
      ${tab === "live" ? liveCard(youtube)
        : iframe(yt(`videoseries?list=${uploadsList()}&rel=0`), "Latest messages")
          + `<div class="video-cap"><h3>Latest from Hope</h3><p class="muted">Pastor Jon Slayden · newest message plays first</p></div>`}
    </div>
  </section>
  <section class="section"><div class="section-head"><h2>Current Series</h2></div>
    <a class="series-feature" href="#/watch/current"><img src="${esc(currentSeries.image)}" alt=""><div class="ov"><div><span>${esc(currentSeries.subtitle || "")}</span><strong>${esc(currentSeries.title)}</strong></div>${playIcon}</div></a>
  </section>
  ${seriesGrid(series)}
  ${footer()}`;
};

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
  return `<section class="section"><div class="section-head"><h2>Past Series</h2></div>
    <div class="series-grid">${series.map((s, i) => `<a href="#/watch/series-${i}"><img src="${esc(s.image)}" alt="" loading="lazy">${esc(s.title)}</a>`).join("")}</div></section>`;
}

views.devotionals = (id) => {
  const list = publishedDevos();
  if (id) {
    const d = state.devos.find(x => x.id === id);
    if (!d) return views.devotionals();
    markRead(d.id);
    topbar({ title: "Devotional", back: "#/devotionals" });
    const i = list.findIndex(x => x.id === d.id);
    const newer = list[i - 1], older = list[i + 1];
    return `<article class="reader">
      <div class="date">${fmtDate(d.date)}${d.series ? " · " + esc(d.series) : ""}</div>
      <h1>${esc(d.title)}</h1>
      <div class="by">${esc(d.author || "")} ${d.sample ? '<span class="tag sample">Sample</span>' : ""}</div>
      ${d.scripture ? `<blockquote class="verse"><p>“${esc(d.scripture)}”</p><cite>${esc(d.scriptureRef)}</cite></blockquote>` : ""}
      <div class="body">${paras(d.body)}</div>
      ${d.reflection ? `<div class="box"><h3>Reflect</h3><p>${esc(d.reflection)}</p></div>` : ""}
      ${d.prayer ? `<div class="box"><h3>Pray</h3><p>${esc(d.prayer)}</p></div>` : ""}
      <div class="btn-row" style="margin:24px 0 6px">
        <button class="btn btn-outline" onclick="shareDevo('${esc(d.id)}')">Share</button>
      </div>
      <div style="display:flex;justify-content:space-between;gap:10px;margin-top:18px;font-weight:600;font-size:14px">
        <span>${older ? `<a href="#/devotionals/${esc(older.id)}">← ${esc(older.title)}</a>` : ""}</span>
        <span style="text-align:right">${newer ? `<a href="#/devotionals/${esc(newer.id)}">${esc(newer.title)} →</a>` : ""}</span>
      </div>
    </article>${footer()}`;
  }
  topbar();
  const read = readSet();
  return `
  <section class="section" style="padding-bottom:14px"><p class="eyebrow">Daily</p><h1 style="font-size:28px;text-transform:uppercase">Devotionals</h1>
    <p class="muted" style="margin:6px 0 0;font-size:14px">A few minutes in God's Word, written by the Hope team.</p></section>
  <label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7b8588" stroke-width="2.2"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>
    <input id="devoSearch" type="search" placeholder="Search devotionals or scripture" oninput="filterDevos(this.value)"></label>
  <section class="section" style="padding-top:0">
    ${list.length ? `<div class="list" id="devoList">${list.map(d => `
      <a href="#/devotionals/${esc(d.id)}" data-q="${esc((d.title + " " + d.scriptureRef + " " + (d.series || "") + " " + d.body).toLowerCase())}">
        <span class="dot ${read.has(d.id) ? "read" : ""}" title="${read.has(d.id) ? "Read" : "Unread"}"></span>
        <span class="txt"><span class="when">${fmtDate(d.date, { month: "short", day: "numeric" })}${d.series ? " · " + esc(d.series) : ""}</span><strong>${esc(d.title)}</strong><small>${esc(d.scriptureRef)}</small></span>${chev}
      </a>`).join("")}</div>` : `<div class="card card-pad"><p class="muted" style="margin:0">New devotionals are coming soon.</p></div>`}
  </section>
  ${footer()}`;
};

window.filterDevos = q => {
  q = q.trim().toLowerCase();
  document.querySelectorAll("#devoList a").forEach(a => { a.style.display = !q || a.dataset.q.includes(q) ? "" : "none"; });
};

window.shareDevo = async id => {
  const d = state.devos.find(x => x.id === id);
  const url = location.href.split("#")[0] + "#/devotionals/" + id;
  const text = `${d.title} — ${d.scriptureRef}`;
  try {
    if (navigator.share) await navigator.share({ title: d.title, text, url });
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
  topbar();
  return `
  <section class="section" style="padding-bottom:14px"><p class="eyebrow">Get connected</p><h1 style="font-size:28px;text-transform:uppercase">There's a place for you</h1></section>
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
  <section class="section"><div class="list">
    ${ext("https://hccmidland.com/contact-us/", `<span class="txt"><strong>Contact us</strong><small>Questions or prayer requests</small></span>${chev}`)}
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
  </div></section>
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
    <div class="socials">${ext(c.facebook, ic.fb)}${ext(c.instagram, ic.ig)}${ext(c.youtube, ic.yt)}</div>
    <p>${esc(c.name)} · ${esc(c.address)}</p>
  </div>`;
}

/* ---------- router ---------- */
function route() {
  const [, name = "home", sub] = (location.hash || "#/home").split("/");
  const view = views[name] || views.home;
  $view.innerHTML = view(sub ? decodeURIComponent(sub) : undefined);
  document.querySelectorAll("#tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === (views[name] ? name : "home")));
  window.scrollTo(0, 0);
}

async function boot() {
  try {
    const get = f => fetch("content/" + f, { cache: "no-cache" }).then(r => r.json());
    const [app, updates, devos] = await Promise.all([get("app.json"), get("updates.json"), get("devotionals.json")]);
    state.app = { ...app, ...updates }; state.devos = devos;
    state.app.announcements = state.app.announcements || [];
    state.app.series = state.app.series || [];
  } catch (e) {
    $view.innerHTML = `<div class="section"><div class="card card-pad"><h3>Can't load content</h3><p class="muted">Check your connection and try again.</p></div></div>`;
    console.error(e); return;
  }
  window.addEventListener("hashchange", route);
  route();
}

boot();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
