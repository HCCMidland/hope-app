/* Hope app: personal and community features.
   Everything personal (saved messages, notes, prayer journal, settings) is kept
   in this phone's storage only. Prayer requests and connect cards are sent to the
   church through Netlify Forms.
   Loaded after app.js; app.js calls into these from its views. */

/* ---------- on-device storage ---------- */
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
};
const KEYS = { saved: "hcc-saved", notes: "hcc-notes", prayers: "hcc-prayers", settings: "hcc-settings",
  dayNotes: "hcc-day-notes", recent: "hcc-recent", seenNew: "hcc-seen-new" };
const WHATS_NEW_VERSION = "2026-12-17b";

const ico = {
  search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  me: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="8.5" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg>`,
  bookmark: on => `<svg width="18" height="18" viewBox="0 0 24 24" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>`,
  share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`,
  note: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>`,
  cal: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`,
  pin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
  listen: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/></svg>`,
  pause: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  text: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19 8 6l5 13M4.8 15h6.4M15 19l3-8 3 8M15.9 16.5h4.2"/></svg>`,
  pray: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-1 2-1.5 5-1.5 8v5L7 19.5M12 3c1 2 1.5 5 1.5 8v5l3.5 3.5"/><path d="M10.5 11 6 14.5V18M13.5 11l4.5 3.5V18"/></svg>`,
  card: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M15 10h3M15 13h3"/></svg>`,
  heart: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/></svg>`,
  spark: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>`,
};

/* ---------- small shared pieces ---------- */
function shareText({ title, text, url }) {
  if (navigator.share) return navigator.share({ title, text, url }).catch(() => {});
  return navigator.clipboard.writeText([text, url].filter(Boolean).join("\n")).then(() => toast("Copied")).catch(() => {});
}

/* Bottom sheet */
function openSheet(html) {
  closeSheet();
  const el = document.createElement("div");
  el.className = "sheet-wrap"; el.id = "sheet";
  el.innerHTML = `<div class="sheet-bg" onclick="closeSheet()"></div><div class="sheet" role="dialog" aria-modal="true"><span class="sheet-grab"></span><button class="sheet-close" onclick="closeSheet()">Done</button>${html}</div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
}
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
window.closeSheet = () => { const el = document.getElementById("sheet"); if (el) el.remove(); };

/* Autosave for note boxes: <textarea oninput="autosave(this)" data-kind="notes" data-key="..."> */
window.autosave = el => {
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    const { kind, key, sub, title, meta } = el.dataset;
    const text = el.value;
    if (kind === "notes") {
      const all = LS.get(KEYS.notes, {});
      if (text.trim()) all[key] = { text, title: title || (all[key] && all[key].title) || "Notes", meta: meta || (all[key] && all[key].meta) || "", updated: new Date().toISOString() };
      else delete all[key];
      LS.set(KEYS.notes, all);
    } else if (kind === "day") {
      const all = LS.get(KEYS.dayNotes, {});
      all[key] = all[key] || {};
      if (text.trim()) all[key][sub] = { text, updated: new Date().toISOString() }; else delete all[key][sub];
      if (!Object.keys(all[key]).length) delete all[key];
      LS.set(KEYS.dayNotes, all);
    }
    const s = el.parentElement.querySelector(".saved-ind");
    if (s) { s.textContent = text.trim() ? "Saved on this phone" : ""; }
  }, 350);
};
const noteBox = ({ kind, key, sub = "", title = "", meta = "", placeholder, value = "" }) =>
  `<textarea class="note-area" rows="6" placeholder="${esc(placeholder)}" data-kind="${kind}" data-key="${esc(key)}" data-sub="${esc(sub)}" data-title="${esc(title)}" data-meta="${esc(meta)}" oninput="autosave(this)">${esc(value)}</textarea>
   <div class="note-foot"><span class="saved-ind">${value.trim() ? "Saved on this phone" : ""}</span></div>`;

/* ---------- text size (reader, notes, messages) ---------- */
const SIZES = [{ n: "Small", s: 0.92 }, { n: "Standard", s: 1 }, { n: "Large", s: 1.12 }, { n: "Extra large", s: 1.26 }];
const settings = () => ({ textSize: 1, ...LS.get(KEYS.settings, {}) });
function applySettings() { document.documentElement.style.setProperty("--rs", SIZES[settings().textSize]?.s || 1); }
window.setTextSize = i => {
  LS.set(KEYS.settings, { ...settings(), textSize: i });
  applySettings();
  document.querySelectorAll(".size-seg button").forEach((b, j) => b.classList.toggle("on", j === i));
};
window.cycleTextSize = () => { const i = (settings().textSize + 1) % SIZES.length; setTextSize(i); toast(`Text size: ${SIZES[i].n}`); };

/* ---------- Listen: reads a devotional day aloud with the phone's voice ---------- */
const Speech = {
  supported: "speechSynthesis" in window,
  chunks: [], i: 0, state: "idle",
  voice() {
    const vs = speechSynthesis.getVoices().filter(v => /^en(-|_)US/i.test(v.lang));
    return vs.find(v => /premium|enhanced/i.test(v.name)) || vs.find(v => /Samantha|Aaron|Ava|Google US/i.test(v.name)) || vs[0] || null;
  },
  start(parts) {
    speechSynthesis.cancel();
    // Short pieces: some phones stop reading long text partway through.
    this.chunks = parts.filter(Boolean).flatMap(p => String(p).replace(/\s+/g, " ").match(/[^.!?]+[.!?”"’)]*\s*|.+$/g) || [])
      .reduce((acc, s) => { const last = acc[acc.length - 1]; if (last && (last + s).length < 220) acc[acc.length - 1] = last + s; else acc.push(s); return acc; }, []);
    this.i = 0; this.state = "playing"; this.next(); this.ui();
  },
  next() {
    if (this.state !== "playing") return;
    if (this.i >= this.chunks.length) { this.state = "idle"; this.ui(); return; }
    const u = new SpeechSynthesisUtterance(this.chunks[this.i]);
    const v = this.voice(); if (v) u.voice = v;
    u.lang = "en-US"; u.rate = 0.96;
    u.onend = () => { this.i++; this.next(); };
    u.onerror = () => { if (this.state === "playing") { this.i++; this.next(); } };
    speechSynthesis.speak(u);
  },
  pause() { this.state = "paused"; speechSynthesis.cancel(); this.ui(); },
  resume() { this.state = "playing"; this.next(); this.ui(); },
  stop() { this.state = "idle"; if (this.supported) speechSynthesis.cancel(); this.ui(); },
  ui() {
    const b = document.getElementById("listenBtn"); if (!b) return;
    b.innerHTML = this.state === "playing" ? `${ico.pause}<span>Pause</span>` : `${ico.listen}<span>${this.state === "paused" ? "Resume" : "Listen"}</span>`;
    b.classList.toggle("on", this.state === "playing");
  },
};
window.toggleListen = (planId, n) => {
  if (Speech.state === "playing") return Speech.pause();
  if (Speech.state === "paused") return Speech.resume();
  const d = planById(planId).days[n - 1];
  const plain = s => String(s || "").replace(/^\s*(\d+[.)]|[*•\-])\s+/gm, "");
  Speech.start([d.title, d.subtitle, d.truth && `Today's truth. ${d.truth}`, ...(d.body || "").split(/\n\s*\n/),
    d.reflection && "Reflect and respond. " + plain(d.reflection), d.action && "Today's action. " + plain(d.action), d.prayer && "Prayer. " + plain(d.prayer)]);
};
const readerTools = (plan, n) => `<div class="reader-tools">
  ${Speech.supported ? `<button class="tool" id="listenBtn" onclick="toggleListen('${esc(plan.id)}', ${n})">${ico.listen}<span>Listen</span></button>` : ""}
  <button class="tool" onclick="cycleTextSize()" aria-label="Text size">${ico.text}<span>Size</span></button>
  <button class="tool" onclick="openReminder('${esc(plan.id)}')">${ico.cal}<span>Remind</span></button>
</div>`;
const dayResponse = (plan, n) => {
  const v = (LS.get(KEYS.dayNotes, {})[plan.id] || {})[n];
  return `<div class="box respond"><h3>My Response</h3>
    ${noteBox({ kind: "day", key: plan.id, sub: String(n), placeholder: "Write a prayer, a thought, or what God is showing you today.", value: v ? v.text : "" })}</div>`;
};

/* ---------- Calendar files (.ics): daily reminders and church events ---------- */
const CENTRAL_TZ = ["BEGIN:VTIMEZONE", "TZID:America/Chicago",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0600", "TZOFFSETTO:-0500", "TZNAME:CDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0600", "TZNAME:CST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
  "END:VTIMEZONE"];
const icsText = s => String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, m => "\\" + m).replace(/\r?\n/g, "\\n");
const icsStamp = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;
const fold = line => { const out = []; while (line.length > 73) { out.push(line.slice(0, 73)); line = " " + line.slice(73); } out.push(line); return out.join("\r\n"); };
/* start: a Date whose clock fields are the wall-clock time (Central for church events, local for reminders) */
function makeIcs({ title, start, minutes = 60, rrule, url, location, description, alarmMinutes, central }) {
  const end = new Date(start.getTime() + minutes * 60000);
  const tz = central ? ";TZID=America/Chicago" : "";
  const utc = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hope Community Church//Hope App//EN", "CALSCALE:GREGORIAN",
    ...(central ? CENTRAL_TZ : []),
    "BEGIN:VEVENT", `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@hopemidland`, `DTSTAMP:${utc}`,
    `DTSTART${tz}:${icsStamp(start)}`, `DTEND${tz}:${icsStamp(end)}`, `SUMMARY:${icsText(title)}`,
    rrule && `RRULE:${rrule}`, location && `LOCATION:${icsText(location)}`, description && `DESCRIPTION:${icsText(description)}`, url && `URL:${url}`,
    alarmMinutes != null && ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(title)}`, `TRIGGER:-PT${alarmMinutes}M`, "END:VALARM"].join("\r\n"),
    "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
  return lines.map(l => l.includes("\r\n") ? l : fold(l)).join("\r\n") + "\r\n";
}
function downloadIcs(name, text) {
  const a = document.createElement("a");
  a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(text);
  a.download = name.replace(/[^\w-]+/g, "-").toLowerCase() + ".ics";
  document.body.appendChild(a); a.click(); a.remove();
}
const appLink = hash => location.href.split("#")[0] + hash;

/* Daily devotional reminder: a repeating calendar event with an alert */
window.openReminder = planId => {
  const plan = planId ? planById(planId) : null;
  const st = plan ? planStatus(plan) : null;
  const left = plan ? Math.max(1, st.total - st.doneCount) : 0;
  openSheet(`<h3>Daily reminder</h3>
    <p class="muted">${plan ? `Adds a reminder to your phone's calendar for each of the ${left} day${left === 1 ? "" : "s"} left in <strong>${esc(plan.title)}</strong>.` : "Adds a daily reminder to your phone's calendar to spend a few minutes with God."}</p>
    <label class="field"><span>What time works best?</span><input type="time" id="remTime" value="07:00"></label>
    <button class="btn btn-red btn-block" onclick="addReminder('${plan ? esc(plan.id) : ""}')">Add to my calendar</button>
    <p class="muted fine">Your calendar app will ask you to confirm. You can delete the reminder there any time.</p>`);
};
window.addReminder = planId => {
  const [h, m] = (document.getElementById("remTime").value || "07:00").split(":").map(Number);
  const start = new Date(); start.setHours(h, m, 0, 0);
  if (start < new Date()) start.setDate(start.getDate() + 1);
  const plan = planId ? planById(planId) : null;
  const st = plan ? planStatus(plan) : null;
  const left = plan ? Math.max(1, st.total - st.doneCount) : 0;
  const ics = makeIcs({
    title: plan ? `Devotional: ${plan.title}` : "Time with God · Hope app",
    start, minutes: 15, alarmMinutes: 0,
    rrule: plan ? `FREQ=DAILY;COUNT=${left}` : "FREQ=DAILY",
    url: appLink(plan ? `#/plans/${plan.id}/${st.nextDay}` : "#/devotionals"),
    description: plan ? `Open the Hope app to read today's day of ${plan.title}.` : "Open the Hope app for today's devotional.",
  });
  downloadIcs(plan ? `${plan.title} reminder` : "hope-daily-reminder", ics);
  closeSheet();
  toast("Opening your calendar…");
};

/* ---------- Events: weekly schedule and dated events (content/events.json) ---------- */
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ICS_DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const asList = v => (Array.isArray(v) ? v : String(v || "").split(/\s*(?:,|&|\band\b)\s*/)).map(s => String(s).trim()).filter(Boolean);
function parseTime(t) {
  const m = String(t || "").trim().match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m?\.?$/i);
  if (!m) return null;
  let h = +m[1] % 12; if (/p/i.test(m[3])) h += 12;
  return h * 60 + (+m[2] || 0);
}
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const timeLabel = mins => { const h = Math.floor(mins / 60), m = mins % 60; return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`; };
const events = () => state.events || { weekly: [], events: [] };

/* Every occurrence from today (Central time) through `days` days out */
function occurrences(days = 7) {
  const now = centralNow();
  const day0 = new Date(now); day0.setHours(0, 0, 0, 0);
  const out = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(day0); d.setDate(day0.getDate() + i);
    for (const w of events().weekly || []) {
      if (!asList(w.days).map(x => x.toLowerCase()).includes(DAY_NAMES[d.getDay()].toLowerCase())) continue;
      for (const t of asList(w.times)) {
        const mins = parseTime(t); if (mins == null) continue;
        const at = new Date(d); at.setHours(0, mins, 0, 0);
        const endMins = parseTime(w.endTime);
        const end = new Date(d); end.setHours(0, endMins != null && endMins > mins ? endMins : mins + 60, 0, 0);
        if (end > now) out.push({ item: w, at, end, weekly: true });
      }
    }
    for (const e of events().events || []) {
      if (e.date !== isoOf(d)) continue;
      const mins = parseTime(e.time);
      const at = new Date(d); at.setHours(0, mins ?? 0, 0, 0);
      const endMins = parseTime(e.endTime);
      const end = new Date(d); end.setHours(0, endMins ?? (mins != null ? mins + 60 : 24 * 60 - 1), 0, 0);
      if (end > now) out.push({ item: e, at, end, allDay: mins == null });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
function dayLabel(d) {
  const t = centralNow(); t.setHours(0, 0, 0, 0);
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - t) / 864e5);
  return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}
const eventLink = it => it.link ? (it.link.startsWith("#") ? `<a href="${esc(it.link)}">Details →</a>` : ext(it.link, "Details →")) : "";
const eventPlace = it => it.location || state.app.church.address;

window.addEventIcs = (kind, i, t) => {
  const c = state.app.church;
  if (kind === "weekly") {
    const w = events().weekly[i];
    const times = asList(w.times);
    const time = t != null ? times[t] : times[0];
    const mins = parseTime(time);
    const ds = asList(w.days).map(x => DAY_NAMES.findIndex(n => n.toLowerCase() === x.toLowerCase())).filter(x => x >= 0);
    const now = centralNow();
    const start = new Date(now); start.setHours(0, mins, 0, 0);
    while (!ds.includes(start.getDay()) || start < now) start.setDate(start.getDate() + 1);
    const endMins = parseTime(w.endTime);
    downloadIcs(w.name, makeIcs({ title: `${w.name} · Hope`, start, central: true, minutes: endMins != null && endMins > mins ? endMins - mins : 60,
      rrule: `FREQ=WEEKLY;BYDAY=${ds.map(x => ICS_DAYS[x]).join(",")}`, location: w.location || `${c.name}, ${c.address}`,
      description: w.detail, url: w.link && !w.link.startsWith("#") ? w.link : appLink("#/events"), alarmMinutes: 60 }));
  } else {
    const e = events().events[i];
    const mins = parseTime(e.time);
    const start = new Date(e.date + "T00:00:00"); start.setHours(0, mins ?? 9 * 60, 0, 0);
    const endMins = parseTime(e.endTime);
    downloadIcs(e.name, makeIcs({ title: e.name, start, central: true, minutes: endMins != null && mins != null && endMins > mins ? endMins - mins : 60,
      location: e.location || `${c.name}, ${c.address}`, description: e.detail, url: e.link && !e.link.startsWith("#") ? e.link : appLink("#/events"), alarmMinutes: 60 }));
  }
  closeSheet();
};
window.pickServiceTime = i => {
  const w = events().weekly[i];
  openSheet(`<h3>${esc(w.name)}</h3><p class="muted">Which time would you like to add to your calendar? It repeats every week.</p>
    <div class="stack">${asList(w.times).map((t, j) => `<button class="btn btn-outline btn-block" onclick="addEventIcs('weekly', ${i}, ${j})">${esc(t)}</button>`).join("")}</div>`);
};
const calBtn = (kind, i, multi) => `<button class="mini-btn" onclick="${multi ? `pickServiceTime(${i})` : `addEventIcs('${kind}', ${i})`}">${ico.cal}<span>Add</span></button>`;

function eventRow(o) {
  const it = o.item;
  const kind = o.weekly ? "weekly" : "events";
  const i = (o.weekly ? events().weekly : events().events).indexOf(it);
  return `<div class="ev-row">
    <div class="ev-time">${o.allDay ? "All day" : (o.times || [o]).map(x => `<span>${timeLabel(x.at.getHours() * 60 + x.at.getMinutes())}</span>`).join("")}</div>
    <div class="ev-txt"><strong>${esc(it.name)}</strong>${it.detail ? `<small>${esc(it.detail)}</small>` : ""}
      <div class="ev-links">${eventLink(it)}${it.location ? `<span class="muted">${esc(it.location)}</span>` : ""}</div></div>
    ${calBtn(kind, i, (o.times || []).length > 1)}
  </div>`;
}

views.events = () => {
  topbar({ title: "Calendar", back: "#/home" });
  const occ = occurrences(7);
  const byDay = [];
  for (const o of occ) {
    const k = isoOf(o.at);
    let g = byDay.find(x => x.k === k); if (!g) byDay.push(g = { k, d: o.at, list: [] });
    const same = g.list.find(x => x.item === o.item);
    if (same) same.times.push(o); else g.list.push({ ...o, times: [o] });
  }
  const today = isoOf(centralNow());
  const later = (events().events || []).map((e, i) => ({ e, i })).filter(({ e }) => e.date && e.date > isoOf(new Date(centralNow().getTime() + 6 * 864e5)))
    .sort((a, b) => a.e.date.localeCompare(b.e.date));
  const c = state.app.church;
  return `<section class="section" style="padding-bottom:10px"><p class="eyebrow">Calendar</p><h1 style="font-size:28px;text-transform:uppercase">This Week at Hope</h1>
      <p class="muted" style="margin:6px 0 0;font-size:14px">Tap <strong>Add</strong> to put anything on your phone's calendar.</p></section>
    <section class="section" style="padding-top:8px">
      ${byDay.length ? byDay.map(g => `<div class="ev-day"><h3>${g.k === today ? "Today" : dayLabel(g.d)}</h3><div class="ev-list">${g.list.map(eventRow).join("")}</div></div>`).join("")
        : `<div class="card card-pad empty"><h3>Nothing on the calendar this week</h3><p class="muted">Check back soon.</p></div>`}
    </section>
    ${later.length ? `<section class="section"><div class="section-head"><h2>Coming Up</h2></div><div class="ev-list">
      ${later.map(({ e, i }) => `<div class="ev-row"><div class="ev-time"><b>${new Date(e.date + "T12:00:00").toLocaleDateString("en-US", { month: "short" })}</b>${new Date(e.date + "T12:00:00").getDate()}</div>
        <div class="ev-txt"><strong>${esc(e.name)}</strong><small>${esc([e.time, e.detail].filter(Boolean).join(" · "))}</small><div class="ev-links">${eventLink(e)}</div></div>${calBtn("events", i)}</div>`).join("")}
    </div></section>` : ""}
    <section class="section"><div class="section-head"><h2>Every Week</h2></div><div class="ev-list">
      ${(events().weekly || []).map((w, i) => `<div class="ev-row"><div class="ev-txt"><strong>${esc(w.name)}</strong>
        <small>${esc(asList(w.days).join(" & "))} · ${esc(asList(w.times).join(", "))}${w.endTime ? "–" + esc(w.endTime) : ""}</small>${w.detail ? `<small>${esc(w.detail)}</small>` : ""}
        <div class="ev-links">${eventLink(w)}</div></div>${calBtn("weekly", i, asList(w.times).length > 1)}</div>`).join("")}
    </div></section>
    <section class="section"><a class="card card-pad place-card" href="${esc(c.mapsUrl)}" target="_blank" rel="noopener">
      <span class="ic">${ico.pin}</span><span><strong>${esc(c.address)}</strong><small>${esc(c.addressNote)} · Get directions →</small></span></a></section>
    ${footer()}`;
};

/* Home: the next few things happening */
function thisWeekStrip() {
  // One card per thing per day: Sunday's three services share a card.
  const occ = [];
  for (const o of occurrences(7)) {
    const same = occ.find(x => x.item === o.item && isoOf(x.at) === isoOf(o.at));
    if (same) same.times.push(o); else occ.push({ ...o, times: [o] });
  }
  occ.splice(6);
  if (!occ.length) return "";
  const times = o => {
    if (o.allDay) return "All day";
    const l = o.times.map(x => timeLabel(x.at.getHours() * 60 + x.at.getMinutes()));
    const sameHalf = l.every(t => t.slice(-2) === l[0].slice(-2));
    return sameHalf && l.length > 1 ? l.map(t => t.slice(0, -3)).join(", ") + " " + l[0].slice(-2) : l.join(", ");
  };
  return `<section class="section"><div class="section-head"><h2>This Week at Hope</h2><a href="#/events">Calendar</a></div>
    <div class="week-strip">${occ.map(o => `<a href="#/events" class="week-card">
      <span class="when">${esc(dayLabel(o.at))}</span><strong>${esc(o.item.name)}</strong>
      <small>${esc(times(o))}</small></a>`).join("")}</div></section>`;
}

/* ---------- Verse of the day (content/verses.json), with a shareable image ---------- */
function todaysVerse() {
  const list = (state.verses || []).filter(v => v && v.text && v.ref);
  if (!list.length) return null;
  const d = new Date(todayISO() + "T12:00:00");
  const day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  return list[day % list.length];
}
function verseCard() {
  const v = todaysVerse();
  if (!v) return "";
  return `<section class="section"><div class="verse-card">
    <p class="eyebrow" style="color:#ffb3ba">Verse of the Day</p>
    <p class="vt${v.text.length > 180 ? " long" : ""}">“${esc(v.text)}”</p>
    <p class="vr">${esc(v.ref)}${v.translation ? ` <span>${esc(v.translation)}</span>` : ""}</p>
    <div class="vbtns">
      <button class="btn btn-red" onclick="shareVerseImage()">${ico.share}Share</button>
      <button class="btn btn-ghost" onclick="openPassage(event, '${esc(v.ref.replace(/:.*$/, ""))}')">Read in context</button>
    </div></div></section>`;
}
/* A branded 4:5 image (slate, Poppins, logo), shared to Instagram, Messages and so on. */
async function shareImage({ eyebrow, text, cite, file, shareText }) {
  toast("Making your image…");
  try {
    await Promise.all([document.fonts.load("600 60px Poppins"), document.fonts.load("700 30px Poppins")]).catch(() => {});
    const W = 1080, H = 1350, pad = 96;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#4a575b"); bg.addColorStop(1, "#2e373a");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = "#ed4452"; g.fillRect(pad, 150, 90, 10);
    g.fillStyle = "#ffb3ba"; g.font = "700 30px Poppins, Helvetica, Arial"; g.textBaseline = "top";
    if ("letterSpacing" in g) g.letterSpacing = "6px";
    g.fillText(eyebrow.toUpperCase(), pad, 190);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
    const maxW = W - pad * 2, bottom = H - 330;
    let top = 280;
    let size = 72, lines = [];
    // Wraps words, keeping the writer's own line breaks.
    const wrap = s => { g.font = `600 ${s}px Poppins, Helvetica, Arial`; const out = [];
      for (const para of String(text).split(/\n+/)) { let line = "";
        for (const w of para.split(" ")) { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
        out.push(line); }
      return out; };
    for (; size >= 30; size -= 2) { lines = wrap(size); if (lines.length * size * 1.38 <= bottom - top) break; }
    const blockH = lines.length * size * 1.38 + (cite ? 80 : 0);
    top += Math.max(0, (bottom - 280 - blockH) * 0.4);
    g.fillStyle = "#ffffff"; g.font = `600 ${size}px Poppins, Helvetica, Arial`;
    lines.forEach((l, i) => g.fillText(l, pad, top + i * size * 1.38));
    if (cite) {
      g.fillStyle = "#ffb3ba"; g.font = "700 34px Poppins, Helvetica, Arial";
      let c = cite.toUpperCase(); while (g.measureText(c).width > maxW && c.length > 4) c = c.slice(0, -2);
      g.fillText(c === cite.toUpperCase() ? c : c.trim() + "…", pad, top + lines.length * size * 1.38 + 36);
    }
    const logo = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = "assets/logo-white.png"; });
    const lh = 96, lw = logo.width * (lh / logo.height);
    g.drawImage(logo, pad, H - 96 - lh, lw, lh);
    g.fillStyle = "rgba(255,255,255,.7)"; g.font = "500 28px Poppins, Helvetica, Arial"; g.textAlign = "right";
    g.fillText("hccmidland.com", W - pad, H - 96 - lh / 2 - 14);
    const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.92));
    const img = new File([blob], file, { type: "image/jpeg" });
    if (navigator.canShare && navigator.canShare({ files: [img] })) {
      await navigator.share({ files: [img], title: eyebrow, text: shareText }).catch(() => {});
    } else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file;
      document.body.appendChild(a); a.click(); a.remove(); toast("Image saved");
    }
  } catch (e) { console.error(e); toast("Couldn't make the image"); }
}
window.shareVerseImage = () => {
  const v = todaysVerse(); if (!v) return;
  return shareImage({ eyebrow: "Verse of the Day", text: `“${v.text}”`, cite: v.ref + (v.translation ? "  ·  " + v.translation : ""),
    file: "verse-of-the-day.jpg", shareText: `${v.text} (${v.ref})` });
};

/* Quote image from a message: type or paste a line that stood out */
window.openQuoteMaker = key => {
  const n = LS.get(KEYS.notes, {})[key] || {};
  const m = /^[\w-]{11}$/.test(key) ? sermonIndex().byId.get(key) : null;
  const sel = String(window.getSelection ? window.getSelection() : "").trim();
  const ta = document.querySelector(`textarea[data-key="${CSS.escape(key)}"]`);
  const picked = sel || (ta && ta.selectionEnd > ta.selectionStart ? ta.value.slice(ta.selectionStart, ta.selectionEnd).trim() : "");
  const cite = m ? [m.speaker, m.title].filter(Boolean).join(" · ") : (n.title || "Hope Community Church");
  window._quoteEyebrow = key.startsWith("sunday-") ? "Sunday at Hope" : (m && m.series) || "Hope Community Church";
  openSheet(`<h3>Share a quote</h3>
    <p class="muted">Type a line that stood out to you. We'll turn it into an image you can post or send.</p>
    <label class="field"><span>Quote</span><textarea id="qText" rows="4" maxlength="320" placeholder="e.g. God is working even when I can't see it.">${esc(picked)}</textarea></label>
    <label class="field"><span>Credit <em>optional</em></span><input id="qCite" value="${esc(cite)}"></label>
    <button class="btn btn-red btn-block" onclick="makeQuote()">Make image</button>`);
};
window.makeQuote = () => {
  const text = document.getElementById("qText").value.trim();
  if (!text) { toast("Type a quote first"); return; }
  const cite = document.getElementById("qCite").value.trim();
  closeSheet();
  shareImage({ eyebrow: window._quoteEyebrow || "Hope Community Church", text: `“${text.replace(/^["“]|["”]$/g, "")}”`, cite, file: "hope-quote.jpg", shareText: text });
};

/* ---------- Live / Sunday banner on Home ---------- */
function liveBanner() {
  const { isLive, msLeft } = liveWindow();
  if (isLive) return `<a class="live-banner" href="#/watch/live"><span class="live-pill">Live now</span><span>Sunday service is streaming</span><b>Watch →</b></a>`;
  const now = centralNow();
  if (now.getDay() === 0 && now.getHours() < 13) {
    return `<a class="live-banner sun" href="#/me/note/${sundayKey()}"><span>It's Sunday! Services at ${state.app.church.serviceTimes.map(t => t.replace(" AM", "")).join(", ")} AM</span><b>Take notes →</b></a>`;
  }
  if (msLeft < 864e5) {
    const h = Math.floor(msLeft / 36e5), m = Math.floor(msLeft / 6e4) % 60;
    return `<a class="live-banner soon" href="#/watch/live"><span>Live stream in ${h ? `${h}h ` : ""}${m}m</span><b>Set up →</b></a>`;
  }
  return "";
}
const sundayKey = () => { const d = centralNow(); d.setDate(d.getDate() - d.getDay()); return "sunday-" + isoOf(d); };
/* Notes box on the Live tab: one note per Sunday, for watching online or in the room */
function sundayNotes() {
  const key = sundayKey();
  const d = new Date(key.slice(7) + "T12:00:00");
  const label = d.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const n = LS.get(KEYS.notes, {})[key];
  return `<section class="section" style="padding-top:0"><div class="card card-pad">
    <div class="row-between"><p class="eyebrow" style="margin:0">Sunday Notes · ${esc(label)}</p><span class="row-links"><button class="mini-link" onclick="openQuoteMaker('${key}')">Quote image</button><a class="mini-link" href="#/me/notes">All notes</a></span></div>
    <p class="muted" style="margin:4px 0 10px;font-size:13px">Watching online or sitting in the room, jot down what stands out.</p>
    ${noteBox({ kind: "notes", key, title: `Sunday, ${label}`, meta: "Sunday service", placeholder: "Scripture, big ideas, next steps…", value: n ? n.text : "" })}
  </div></section>`;
}

/* ---------- Messages: save, share, notes, recently watched ---------- */
const isSaved = id => LS.get(KEYS.saved, []).some(s => s.id === id);
window.toggleSave = id => {
  let all = LS.get(KEYS.saved, []);
  const on = !all.some(s => s.id === id);
  all = on ? [{ id, at: new Date().toISOString() }, ...all] : all.filter(s => s.id !== id);
  LS.set(KEYS.saved, all);
  const b = document.getElementById("saveBtn");
  if (b) { b.classList.toggle("on", on); b.innerHTML = `${ico.bookmark(on)}<span>${on ? "Saved" : "Save"}</span>`; }
  toast(on ? "Saved to My Hope" : "Removed from saved");
};
window.shareMessage = id => {
  const m = sermonIndex().byId.get(id);
  shareText({ title: m ? m.title : "Message", text: m ? `${m.title}, a message from Hope Community Church` : "A message from Hope Community Church", url: "https://youtu.be/" + id });
};
function recordRecent(id) {
  const all = LS.get(KEYS.recent, []).filter(x => x !== id);
  LS.set(KEYS.recent, [id, ...all].slice(0, 12));
}
function messageExtras(m) {
  recordRecent(m.id);
  const saved = isSaved(m.id);
  const n = LS.get(KEYS.notes, {})[m.id];
  return `<div class="action-row">
      <button class="act ${saved ? "on" : ""}" id="saveBtn" onclick="toggleSave('${esc(m.id)}')">${ico.bookmark(saved)}<span>${saved ? "Saved" : "Save"}</span></button>
      <button class="act" onclick="shareMessage('${esc(m.id)}')">${ico.share}<span>Share</span></button>
      <button class="act" onclick="document.getElementById('msgNotes').scrollIntoView({behavior:'smooth',block:'center'});document.querySelector('#msgNotes textarea').focus({preventScroll:true})">${ico.note}<span>Notes</span></button>
    </div>
    <div class="card card-pad" id="msgNotes" style="margin-top:16px">
      <div class="row-between"><p class="eyebrow" style="margin:0">My Notes</p><span class="row-links"><button class="mini-link" onclick="openQuoteMaker('${esc(m.id)}')">Quote image</button>${n ? `<button class="mini-link" onclick="shareNote('${esc(m.id)}')">Share notes</button>` : ""}</span></div>
      ${noteBox({ kind: "notes", key: m.id, title: m.title, meta: [m.series, shortDate(m.date)].filter(Boolean).join(" · "), placeholder: "Take notes as you watch. They're saved on this phone.", value: n ? n.text : "" })}
    </div>
    ${m.discussion ? `<div class="box rich" style="margin-top:16px"><h3>Talk About It</h3>${rich(m.discussion)}</div>` : ""}`;
}
window.shareNote = key => {
  const n = LS.get(KEYS.notes, {})[key];
  if (!n) return;
  const link = /^[\w-]{11}$/.test(key) ? "https://youtu.be/" + key : "";
  shareText({ title: n.title, text: `${n.title}\n${n.meta ? n.meta + "\n" : ""}\n${n.text}`, url: link });
};

/* ---------- My Hope: everything saved on this phone ---------- */
views.me = (sub, sub2) => {
  if (sub === "notes") return notesPage();
  if (sub === "note") return noteEditor(sub2);
  if (sub === "saved") return savedPage();
  topbar({ title: "My Hope", back: "#/home" });
  const idx = sermonIndex();
  const statuses = state.plans.map(p => planStatus(p));
  const daysRead = statuses.reduce((n, s) => n + s.doneCount, 0);
  const finished = statuses.filter(s => s.finished).length;
  const prayers = LS.get(KEYS.prayers, []);
  const answered = prayers.filter(p => p.answered).length;
  const saved = LS.get(KEYS.saved, []).map(s => idx.byId.get(s.id)).filter(Boolean);
  const recent = LS.get(KEYS.recent, []).map(id => idx.byId.get(id)).filter(Boolean).slice(0, 4);
  const notes = Object.entries(LS.get(KEYS.notes, {})).sort((a, b) => b[1].updated.localeCompare(a[1].updated));
  const reflections = Object.entries(LS.get(KEYS.dayNotes, {})).flatMap(([pid, days]) => Object.entries(days).map(([d, v]) => ({ plan: planById(pid), pid, d: +d, ...v })))
    .filter(r => r.plan).sort((a, b) => b.updated.localeCompare(a.updated));
  const ts = settings().textSize;
  return `<section class="section" style="padding-bottom:12px"><p class="eyebrow">Saved on this phone</p><h1 style="font-size:28px;text-transform:uppercase">My Hope</h1></section>
  <section class="section" style="padding-top:0"><div class="stat-grid">
    <a href="#/devotionals"><strong>${daysRead}</strong><span>Days read</span></a>
    <a href="#/devotionals/completed"><strong>${finished}</strong><span>Plans finished</span></a>
    <a href="#/devotionals"><strong>${streak()}</strong><span>Day streak</span></a>
    <a href="#/prayer/journal"><strong>${answered}</strong><span>Answered prayers</span></a>
  </div></section>

  ${activityChart() ? `<section class="section" style="padding-top:0">${activityChart()}</section>` : ""}

  <section class="section"><div class="section-head"><h2>Saved Messages</h2>${saved.length > 3 ? `<a href="#/me/saved">See all</a>` : ""}</div>
    ${saved.length ? msgList(saved.slice(0, 3)) : `<div class="card card-pad hint">${ico.bookmark(false)}<p>Tap <strong>Save</strong> on any message to keep it here.</p></div>`}</section>

  <section class="section"><div class="section-head"><h2>Sermon Notes</h2>${notes.length ? `<a href="#/me/notes">See all</a>` : ""}</div>
    ${notes.length ? `<div class="list">${notes.slice(0, 3).map(([k, n]) => noteRow(k, n)).join("")}</div>`
      : `<div class="card card-pad hint">${ico.note}<p>Take notes on any message, or on Sundays from the <a href="#/watch/live">Live</a> tab.</p></div>`}</section>

  <section class="section"><div class="section-head"><h2>Prayer Journal</h2><a href="#/prayer/journal">Open</a></div>
    <a class="card card-pad hint" href="#/prayer/journal" style="color:inherit">${ico.pray}<p>${prayers.length ? `<strong>${prayers.length - answered}</strong> praying · <strong>${answered}</strong> answered` : "Keep track of what you're praying for, and remember how God answers."}</p>${chev}</a></section>

  ${reflections.length ? `<section class="section"><div class="section-head"><h2>Devotional Responses</h2></div><div class="list">
    ${reflections.slice(0, 5).map(r => `<a href="#/plans/${esc(r.pid)}/${r.d}"><span class="txt"><span class="when">${esc(r.plan.title)} · Day ${r.d}</span><strong>${esc(r.plan.days[r.d - 1]?.title || "")}</strong><small>${esc(r.text.slice(0, 90))}${r.text.length > 90 ? "…" : ""}</small></span>${chev}</a>`).join("")}
  </div></section>` : ""}

  ${recent.length ? `<section class="section"><div class="section-head"><h2>Recently Watched</h2></div>${msgList(recent)}</section>` : ""}

  <section class="section"><div class="section-head"><h2>Settings</h2></div>
    <div class="card card-pad">
      <p class="eyebrow">Reading text size</p>
      <div class="seg size-seg" style="margin:0">${SIZES.map((s, i) => `<button class="${i === ts ? "on" : ""}" onclick="setTextSize(${i})" style="font-size:${11 + i * 2}px">${i === 0 ? "A" : i === 1 ? "A" : i === 2 ? "A" : "A"}</button>`).join("")}</div>
      <p class="sample-text">“The Lord is my shepherd…” This is how devotionals and notes will look.</p>
    </div>
    <div class="list" style="margin-top:12px">
      <button class="row-btn" onclick="openReminder()"><span class="txt"><strong>Daily reminder</strong><small>Add a daily time with God to your calendar</small></span>${chev}</button>
      <button class="row-btn" onclick="exportMine()"><span class="txt"><strong>Save a backup</strong><small>Download your notes, prayers and progress</small></span>${chev}</button>
      <label class="row-btn"><span class="txt"><strong>Restore a backup</strong><small>Moving to a new phone? Open your backup file</small></span>${chev}<input type="file" accept="application/json,.json" hidden onchange="importMine(this)"></label>
    </div>
    <p class="muted fine" style="text-align:center;margin-top:14px">Everything on this page stays on this phone. None of it is sent to the church.</p>
  </section>
  ${footer()}`;
};
const noteRow = (k, n) => `<a href="#/me/note/${esc(k)}"><span class="txt"><span class="when">${esc(n.meta || "Notes")}</span><strong>${esc(n.title)}</strong><small>${esc(n.text.slice(0, 90))}${n.text.length > 90 ? "…" : ""}</small></span>${chev}</a>`;

function notesPage() {
  topbar({ title: "Sermon Notes", back: "#/me" });
  const notes = Object.entries(LS.get(KEYS.notes, {})).sort((a, b) => b[1].updated.localeCompare(a[1].updated));
  return `<section class="section" style="padding-bottom:12px"><p class="eyebrow">My Hope</p><h1 style="font-size:28px;text-transform:uppercase">Sermon Notes</h1></section>
    <section class="section" style="padding-top:0">${notes.length ? `<div class="list">${notes.map(([k, n]) => noteRow(k, n)).join("")}</div>`
      : `<div class="card card-pad empty"><h3>No notes yet</h3><p class="muted">Open any message and tap Notes, or use Sunday Notes on the Live tab.</p><a class="btn btn-red" href="#/watch/live">Sunday Notes</a></div>`}</section>${footer()}`;
}
function noteEditor(key) {
  const n = LS.get(KEYS.notes, {})[key];
  const isMsg = /^[\w-]{11}$/.test(key);
  const m = isMsg ? sermonIndex().byId.get(key) : null;
  let title = n?.title || m?.title || "Notes", meta = n?.meta || "";
  if (key.startsWith("sunday-")) { const d = new Date(key.slice(7) + "T12:00:00"); title = `Sunday, ${d.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`; meta = "Sunday service"; }
  topbar({ title: "Notes", back: "#/me/notes" });
  return `<section class="section" style="padding-bottom:8px"><p class="eyebrow">${esc(meta || "Notes")}</p><h1 style="font-size:24px">${esc(title)}</h1>
      ${isMsg ? `<p style="margin:8px 0 0;font-size:14px;font-weight:600"><a href="#/watch/m/${esc(key)}">Watch this message →</a></p>` : ""}</section>
    <section class="section" style="padding-top:8px"><div class="card card-pad">
      ${noteBox({ kind: "notes", key, title, meta, placeholder: "Write your notes here…", value: n ? n.text : "" })}
    </div>
    <div class="btn-row" style="margin-top:14px"><button class="btn btn-outline" onclick="shareNote('${esc(key)}')">Share</button>
      <button class="btn btn-outline" onclick="openQuoteMaker('${esc(key)}')">Quote image</button>
      ${n ? `<button class="btn btn-outline" style="border-color:#c9c4b8;color:var(--muted)" onclick="deleteNote('${esc(key)}')">Delete</button>` : ""}</div></section>${footer()}`;
}
window.deleteNote = key => {
  if (!confirm("Delete these notes? This can't be undone.")) return;
  const all = LS.get(KEYS.notes, {}); delete all[key]; LS.set(KEYS.notes, all);
  location.hash = "#/me/notes";
};
function savedPage() {
  topbar({ title: "Saved", back: "#/me" });
  const idx = sermonIndex();
  const saved = LS.get(KEYS.saved, []).map(s => idx.byId.get(s.id)).filter(Boolean);
  return `<section class="section" style="padding-bottom:12px"><p class="eyebrow">My Hope</p><h1 style="font-size:28px;text-transform:uppercase">Saved Messages</h1></section>
    <section class="section" style="padding-top:0">${saved.length ? msgList(saved) : `<div class="card card-pad empty"><h3>Nothing saved yet</h3><p class="muted">Tap Save on any message to keep it here.</p></div>`}</section>${footer()}`;
}

/* Backup and restore: one file with everything personal */
window.exportMine = () => {
  const data = { app: "hope", version: 1, exported: new Date().toISOString(),
    progress: allProgress(), ...Object.fromEntries(Object.entries(KEYS).map(([k, v]) => [k, LS.get(v, null)])) };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `hope-app-backup-${todayISO()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  toast("Backup saved");
};
window.importMine = input => {
  const f = input.files && input.files[0]; if (!f) return;
  f.text().then(t => {
    const d = JSON.parse(t);
    if (d.app !== "hope") throw new Error("not a Hope backup");
    if (!confirm("Restore this backup? It replaces the notes, prayers and progress on this phone.")) return;
    if (d.progress) saveProgress(d.progress);
    for (const [k, v] of Object.entries(KEYS)) if (d[k] != null) LS.set(v, d[k]);
    applySettings(); toast("Backup restored"); route();
  }).catch(() => toast("That file isn't a Hope backup"));
};

/* ---------- Prayer: request prayer (sent to the church) and a personal journal ---------- */
views.prayer = sub => {
  const tab = sub === "journal" ? "journal" : "request";
  topbar({ title: "Prayer", back: "#/connect" });
  const value = (state.app.values || []).find(v => v.name === "Prayer");
  return `<section class="section" style="padding-bottom:14px"><p class="eyebrow">Prayer</p><h1 style="font-size:28px;text-transform:uppercase">How can we pray for you?</h1>
      ${value ? `<p class="muted" style="margin:6px 0 0;font-size:14px">${esc(value.text)} <span style="white-space:nowrap">(${esc(value.ref)})</span></p>` : ""}</section>
    <div class="seg" role="tablist" style="margin-bottom:16px">
      <button class="${tab === "request" ? "on" : ""}" onclick="location.hash='#/prayer'">Request prayer</button>
      <button class="${tab === "journal" ? "on" : ""}" onclick="location.hash='#/prayer/journal'">My journal</button>
    </div>
    <section class="section" style="padding-top:0">${tab === "request" ? prayerForm() : prayerJournal()}</section>${footer()}`;
};
function prayerForm() {
  return `<form class="card card-pad form" id="prayerForm" onsubmit="return sendForm(event, 'prayer-request')">
    <input type="hidden" name="form-name" value="prayer-request"><p hidden><label>Leave empty <input name="bot-field"></label></p>
    <label class="field"><span>Your prayer request</span><textarea name="request" rows="6" required placeholder="Share as much or as little as you'd like."></textarea></label>
    <label class="field"><span>Your name <em>optional</em></span><input name="name" autocomplete="name"></label>
    <label class="field"><span>Email or phone <em>optional</em></span><input name="contact" autocomplete="email" placeholder="If you'd like someone to follow up"></label>
    <label class="check-line"><input type="checkbox" name="private" value="Yes"><span>Keep this private: church staff only</span></label>
    <label class="check-line"><input type="checkbox" id="alsoJournal" checked><span>Also add it to my prayer journal on this phone</span></label>
    <button class="btn btn-red btn-block" type="submit">Send prayer request</button>
    <p class="muted fine">Your request goes to the Hope Community Church staff.</p>
  </form>`;
}
function prayerJournal() {
  const all = LS.get(KEYS.prayers, []);
  const open = all.filter(p => !p.answered), done = all.filter(p => p.answered);
  const today = todayISO();
  return `<div class="card card-pad form">
      <label class="field" style="margin:0"><span>Add something you're praying for</span><textarea id="newPrayer" rows="3" placeholder="e.g. My friend's surgery on Friday"></textarea></label>
      <button class="btn btn-red btn-block" style="margin-top:12px" onclick="addPrayer()">Add to journal</button></div>
    ${open.length ? `<div class="section-head" style="margin-top:24px"><h2>Praying For</h2></div><div class="pray-list">
      ${open.map(p => `<div class="pray-item"><p>${esc(p.text)}</p><small class="muted">Added ${shortDate(p.created)}${p.prayed ? ` · prayed ${p.prayed} time${p.prayed === 1 ? "" : "s"}` : ""}</small>
        <div class="pray-btns"><button class="mini-btn ${p.lastPrayed === today ? "on" : ""}" onclick="prayedFor('${p.id}')">${p.lastPrayed === today ? "✓ Prayed today" : "I prayed"}</button>
          <button class="mini-btn" onclick="markAnswered('${p.id}')">Answered</button>
          <button class="mini-btn ghost" onclick="removePrayer('${p.id}')" aria-label="Delete">Delete</button></div></div>`).join("")}</div>` : ""}
    ${done.length ? `<div class="section-head" style="margin-top:24px"><h2>Answered</h2></div><div class="pray-list">
      ${done.map(p => `<div class="pray-item answered"><span class="check on">${checkIcon}</span><div><p>${esc(p.text)}</p>${p.answerNote ? `<p class="answer">${esc(p.answerNote)}</p>` : ""}<small class="muted">Answered ${shortDate(p.answered)}</small>
        <div class="pray-btns"><button class="mini-btn ghost" onclick="removePrayer('${p.id}')">Delete</button></div></div></div>`).join("")}</div>` : ""}
    ${!all.length ? `<p class="muted" style="text-align:center;margin-top:20px;font-size:14px">Your journal is private and stays on this phone.</p>` : ""}`;
}
const savePrayers = all => LS.set(KEYS.prayers, all);
window.addPrayer = (text) => {
  const el = document.getElementById("newPrayer");
  text = (text ?? (el && el.value) ?? "").trim();
  if (!text) return;
  savePrayers([{ id: Date.now().toString(36), text, created: todayISO(), prayed: 0 }, ...LS.get(KEYS.prayers, [])]);
  if (el) { route(); toast("Added to your journal"); }
};
window.prayedFor = id => {
  const all = LS.get(KEYS.prayers, []); const p = all.find(x => x.id === id); if (!p) return;
  if (p.lastPrayed !== todayISO()) { p.prayed = (p.prayed || 0) + 1; p.lastPrayed = todayISO(); }
  savePrayers(all); route();
};
window.markAnswered = id => {
  const p = LS.get(KEYS.prayers, []).find(x => x.id === id); if (!p) return;
  openSheet(`<h3>Answered prayer</h3><p class="muted">“${esc(p.text)}”</p>
    <label class="field"><span>How did God answer? <em>optional</em></span><textarea id="answerNote" rows="3"></textarea></label>
    <button class="btn btn-red btn-block" onclick="saveAnswer('${p.id}')">Mark as answered</button>`);
};
window.saveAnswer = id => {
  const all = LS.get(KEYS.prayers, []); const p = all.find(x => x.id === id); if (!p) return;
  p.answered = todayISO(); p.answerNote = (document.getElementById("answerNote").value || "").trim();
  savePrayers(all); closeSheet(); route(); toast("Praise God! 🙌");
};
window.removePrayer = id => {
  if (!confirm("Delete this from your journal?")) return;
  savePrayers(LS.get(KEYS.prayers, []).filter(x => x.id !== id)); route();
};

/* Netlify Forms: the form must also exist in index.html so Netlify knows its fields. */
window.sendForm = (e, name) => {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector("button[type=submit]");
  const data = new FormData(form);
  const body = new URLSearchParams();
  for (const [k, v] of data) body.append(k, v);
  // Several checked boxes with one name: send them as one comma-separated field.
  const merged = new URLSearchParams();
  for (const k of new Set(body.keys())) merged.set(k, body.getAll(k).join(", "));
  btn.disabled = true; btn.textContent = "Sending…";
  fetch("/", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: merged.toString() })
    .then(r => { if (!r.ok) throw new Error(r.status); })
    .then(() => {
      if (name === "prayer-request" && document.getElementById("alsoJournal")?.checked) addPrayer(String(data.get("request") || ""));
      form.outerHTML = `<div class="card card-pad empty sent"><span class="big-check">${checkIcon}</span>
        <h3>${name === "prayer-request" ? "Thank you. We'll be praying." : "Thanks! We got your card."}</h3>
        <p class="muted">${name === "prayer-request" ? "Your request was sent to the Hope staff." : "Someone from Hope will be in touch soon."}</p>
        <a class="btn btn-outline" href="${name === "prayer-request" ? "#/prayer/journal" : "#/connect"}">${name === "prayer-request" ? "Open my journal" : "Back to Connect"}</a></div>`;
      window.scrollTo({ top: 0, behavior: "smooth" });
    })
    .catch(() => {
      btn.disabled = false; btn.textContent = "Try again";
      toast("Couldn't send. Check your connection and try again.");
    });
  return false;
};

/* ---------- Connect card: "I'm new" / next steps ---------- */
function connectCard() {
  topbar({ title: "Connect Card", back: "#/connect" });
  const opts = ["Follow Jesus", "Get baptized", "Join a group", "Serve on the Dream Team", "Take the Equip class", "Learn about Hope Kids", "Talk with a pastor"];
  return `<section class="section" style="padding-bottom:14px"><p class="eyebrow">Connect card</p><h1 style="font-size:28px;text-transform:uppercase">We'd love to meet you</h1>
      <p class="muted" style="margin:6px 0 0;font-size:14px">New to Hope, or ready for a next step? Let us know and we'll reach out.</p></section>
    <section class="section" style="padding-top:0">
    <form class="card card-pad form" onsubmit="return sendForm(event, 'connect-card')">
      <input type="hidden" name="form-name" value="connect-card"><p hidden><label>Leave empty <input name="bot-field"></label></p>
      <div class="two"><label class="field"><span>First name</span><input name="first" required autocomplete="given-name"></label>
        <label class="field"><span>Last name</span><input name="last" autocomplete="family-name"></label></div>
      <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email"></label>
      <label class="field"><span>Phone <em>optional</em></span><input name="phone" type="tel" autocomplete="tel"></label>
      <fieldset class="field"><span>This is my…</span>
        <div class="pill-choice">${["First visit", "Second visit", "Home church"].map((o, i) => `<label><input type="radio" name="visit" value="${o}" ${i === 0 ? "checked" : ""}><span>${o}</span></label>`).join("")}</div></fieldset>
      <fieldset class="field"><span>I'd like to… <em>pick any</em></span>
        <div class="pill-choice">${opts.map(o => `<label><input type="checkbox" name="interests" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</div></fieldset>
      <label class="field"><span>Anything else? <em>optional</em></span><textarea name="message" rows="3"></textarea></label>
      <button class="btn btn-red btn-block" type="submit">Send</button>
      <p class="muted fine">Your card goes to the Hope Community Church staff.</p>
    </form></section>${footer()}`;
}

/* ---------- Search everything ---------- */
views.search = () => {
  topbar({ title: "Search", back: "#/home" });
  setTimeout(() => document.getElementById("allSearch")?.focus(), 50);
  return `<section class="section" style="padding-bottom:8px">
      <label class="search"><span style="color:var(--muted)">${ico.search}</span><input type="search" id="allSearch" placeholder="Messages, plans, groups, events…" oninput="searchAll(this.value)" autocomplete="off"></label></section>
    <div id="allResults"><section class="section" style="padding-top:4px"><p class="muted" style="font-size:13px;margin:0 2px 10px">Try</p>
      <div class="chips" style="margin:0">${["Anxiety", "Marriage", "Prayer", "Kids", "Groups", "Give", "Reset"].map(w => `<button class="chip" onclick="document.getElementById('allSearch').value='${w}';searchAll('${w}')">${w}</button>`).join("")}</div></section></div>
    ${footer()}`;
};
window.searchAll = q => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const box = document.getElementById("allResults");
  if (!words.length) { box.innerHTML = ""; return; }
  const hit = (...parts) => { const h = parts.filter(Boolean).join(" ").toLowerCase(); return words.every(w => h.includes(w)); };
  const idx = sermonIndex();
  const msgs = idx.messages.filter(m => hit(m.title, m.ref, m.series, m.speaker, m.summary, ...m.themes)).slice(0, 8);
  const themes = idx.themes.filter(t => hit(t.name, t.description));
  const plans = state.plans.filter(p => hit(p.title, p.subtitle, p.description, ...p.days.map(d => d.title + " " + (d.scriptureRef || ""))));
  const pages = [
    { n: "Give", d: "Give online, by text or by mail", h: "#/give", k: "give giving tithe tithing donate offering money" },
    { n: "Hope Kids", d: "Infants through 6th grade", h: "#/connect/kids", k: "kids children nursery check-in mother's room students" },
    { n: "Prayer request", d: "Let us pray for you", h: "#/prayer", k: "prayer pray request help" },
    { n: "Prayer journal", d: "Your private prayer list", h: "#/prayer/journal", k: "prayer journal answered" },
    { n: "Connect card", d: "New here? Take a next step", h: "#/connect/card", k: "new visitor connect card first time baptism serve" },
    { n: "Calendar", d: "This week at Hope", h: "#/events", k: "calendar events schedule this week sunday wednesday times" },
    { n: "Sunday notes", d: "Take notes during the service", h: "#/watch/live", k: "notes sunday live sermon" },
    { n: "My Hope", d: "Saved messages, notes and settings", h: "#/me", k: "saved notes settings backup text size reminder me profile" },
    { n: "Our Team", d: "Meet the Hope staff", h: "#/connect", k: "team staff pastor pastors who leaders" },
    { n: "What We Value", d: "Excellence, unity, life change, community, prayer", h: "#/connect", k: "values beliefs believe about" },
    { n: "Giving reminder", d: "A calendar reminder to give", h: "#/give", k: "giving reminder tithe" },
    { n: "Contact us", d: "Questions or prayer requests", h: state.app.church.website + "/contact-us/", k: "contact email phone office staff" },
  ].filter(p => hit(p.n, p.d, p.k));
  const groups = state.app.groups.filter(g => hit(g.name, g.when, g.detail));
  const evs = [...(events().weekly || []), ...(events().events || [])].filter(e => hit(e.name, e.detail, asList(e.days).join(" ")));
  const sec = (t, html) => html ? `<section class="section" style="padding-top:14px"><div class="section-head"><h2>${t}</h2></div>${html}</section>` : "";
  const out = [
    sec("Pages", pages.length ? `<div class="list">${pages.map(p => (p.h.startsWith("#") ? `<a href="${p.h}">` : `<a href="${esc(p.h)}" target="_blank" rel="noopener">`) + `<span class="txt"><strong>${esc(p.n)}</strong><small>${esc(p.d)}</small></span>${chev}</a>`).join("")}</div>` : ""),
    sec("Themes", themes.length ? themeChips(themes.map(t => t.name), "results") : ""),
    sec("Messages", msgs.length ? msgList(msgs) : ""),
    sec("Devotional Plans", plans.length ? `<div class="list">${plans.map(p => `<a href="#/plans/${esc(p.id)}"><span class="txt"><strong>${esc(p.title)}</strong><small>${p.days.length} days</small></span>${chev}</a>`).join("")}</div>` : ""),
    sec("Groups", groups.length ? `<div class="list">${groups.map(g => ext(g.link, `<span class="txt"><span class="when">${esc(g.when)}</span><strong>${esc(g.name)}</strong><small>${esc(g.detail)}</small></span>${chev}`)).join("")}</div>` : ""),
    sec("Calendar", evs.length ? `<div class="list">${evs.map(e => `<a href="#/events"><span class="txt"><strong>${esc(e.name)}</strong><small>${esc(e.date ? shortDate(e.date) : asList(e.days).join(" & ") + " · " + asList(e.times).join(", "))}</small></span>${chev}</a>`).join("")}</div>` : ""),
  ].join("");
  box.innerHTML = out || `<section class="section"><div class="card card-pad empty"><h3>Nothing found</h3><p class="muted" style="margin:0">Try a different word.</p></div></section>`;
};

/* ---------- Invite a friend ---------- */
function inviteCard() {
  return `<section class="section"><div class="invite">
    <div><p class="eyebrow">Invite someone</p><strong>Who could you bring this Sunday?</strong>
      <small>Send a friend our service times and address.</small></div>
    <button class="btn btn-red" onclick="inviteFriend()">${ico.share}Invite</button></div></section>`;
}
window.inviteFriend = () => {
  const c = state.app.church;
  shareText({ title: c.name, text: `Join me at ${c.name} this Sunday! Services at ${c.serviceTimes.join(", ")} · ${c.address}`, url: c.website });
};

/* ---------- What's new (for reviewing this update) ---------- */
const NEW_FEATURES = [
  { t: "My Hope", d: "Saved messages, sermon notes, prayer journal, devotional responses, reading stats and settings, all in one place. Tap the person icon at the top.", h: "#/me" },
  { t: "Sermon notes", d: "Take notes on any message, and Sunday Notes on the Live tab for following along online or in the room. Share them with one tap.", h: "#/watch/live" },
  { t: "Save & share messages", d: "Save messages to watch later and share them with a friend.", h: "#/watch" },
  { t: "Listen to devotionals", d: "Each devotional day can be read aloud with the phone's voice, perfect for the drive to work.", h: "#/devotionals/find" },
  { t: "Text size & daily reminders", d: "Bigger text for reading, and a daily reminder added to your own calendar.", h: "#/me" },
  { t: "My Response", d: "Write a prayer or thought at the end of each devotional day. It's kept with your plan.", h: "#/devotionals" },
  { t: "This Week at Hope", d: "A calendar of what's happening this week, with one-tap Add to Calendar and directions. Staff can add events in the editor.", h: "#/events" },
  { t: "Prayer requests & journal", d: "Send a prayer request to the staff, and keep a private journal of what you're praying for and how God answered.", h: "#/prayer" },
  { t: "Connect card", d: "New here or ready for a next step? Fill out a card right in the app.", h: "#/connect/card" },
  { t: "Verse of the day", d: "A new verse on the Home screen every day, shareable as a branded image for social media.", h: "#/home" },
  { t: "Live & Sunday banner", d: "Home shows when we're live, a countdown before the stream, and quick Sunday notes on Sunday mornings.", h: "#/home" },
  { t: "Search everything", d: "Find messages, plans, groups, events and pages from one search.", h: "#/search" },
  { t: "Invite a friend", d: "Share service times and the address with a friend in one tap.", h: "#/home" },
  { t: "Read Scripture in the app", d: "Tap any Bible reference in a devotional, message or verse to read the passage right there.", h: "#/plans/reset/1" },
  { t: "Quote images", d: "Turn a line from a message into a branded image to post or text. Find Quote image next to your notes.", h: "#/watch/live" },
  { t: "Latest message on Home", d: "The newest message, front and center.", h: "#/home" },
  { t: "Our Team & What We Value", d: "Meet the staff and see Hope's values with their Scriptures, on the Connect tab.", h: "#/connect" },
  { t: "Reading activity", d: "A chart in My Hope of the days you've spent in a devotional over the last 12 weeks.", h: "#/me" },
  { t: "Giving reminder", d: "A repeating calendar reminder with a link to give, on the Give tab.", h: "#/give" },
  { t: "Home Screen tip", d: "Shows people how to put the app on their Home Screen until the App Store app is ready.", h: "#/home" },
];
views.new = () => {
  topbar({ title: "What's New", back: "#/home" });
  LS.set(KEYS.seenNew, WHATS_NEW_VERSION);
  return `<section class="section" style="padding-bottom:12px"><p class="eyebrow">New in the app</p><h1 style="font-size:28px;text-transform:uppercase">What's New</h1></section>
    <section class="section" style="padding-top:0"><div class="list">
      ${NEW_FEATURES.map(f => `<a href="${f.h}"><span class="txt"><strong>${esc(f.t)}</strong><small>${esc(f.d)}</small></span>${chev}</a>`).join("")}
    </div></section>${footer()}`;
};
const whatsNewBanner = () => LS.get(KEYS.seenNew, "") === WHATS_NEW_VERSION ? "" :
  `<section class="section" style="padding-top:8px"><a class="new-banner" href="#/new"><span class="ic">${ico.spark}</span><span><strong>New in the Hope app</strong><small>Sermon notes, prayer, calendar and more</small></span>${chev}</a></section>`;

/* ---------- Connect page additions ---------- */
const connectTop = () => `<section class="section" style="padding-top:4px"><div class="action-cards">
    <a href="#/connect/card"><span class="ic">${ico.card}</span><strong>Connect card</strong><small>New here? Start here</small></a>
    <a href="#/prayer"><span class="ic">${ico.pray}</span><strong>Prayer</strong><small>How can we pray?</small></a>
    <a href="#/events"><span class="ic">${ico.cal}</span><strong>Calendar</strong><small>This week at Hope</small></a>
  </div></section>`;

/* ---------- Read Scripture in the app ----------
   Opens a passage in a sheet, from the World English Bible (public domain) via
   bible-api.com. If that can't be reached, the link opens Bible Gateway instead. */
const PASSAGE_KEY = "hcc-passages";
window.openPassage = (e, ref) => {
  if (typeof fetch !== "function") return true;
  e.preventDefault();
  ref = String(ref).trim();
  const q = ref.replace(/[–—]/g, "-");
  const bg = "https://www.biblegateway.com/passage/?search=" + encodeURIComponent(q);
  const foot = `<div class="passage-foot"><span>World English Bible</span>${ext(bg, "Other translations →")}</div>`;
  openSheet(`<p class="eyebrow">Scripture</p><h3>${esc(ref)}</h3><div class="passage" id="passage"><p class="muted">Loading…</p></div>${foot}`);
  const cache = LS.get(PASSAGE_KEY, {});
  const show = d => {
    const el = document.getElementById("passage"); if (!el) return;
    let ch = null;
    el.innerHTML = d.verses.map(v => {
      const head = ch !== null && v.chapter !== ch ? `<span class="ch">Chapter ${v.chapter}</span>` : "";
      ch = v.chapter;
      return `${head}<sup>${v.verse}</sup>${esc(v.text.replace(/\s+/g, " ").trim())} `;
    }).join("");
  };
  if (cache[q]) return show(cache[q]), false;
  fetch(`https://bible-api.com/${encodeURIComponent(q)}?translation=web`)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      if (!d.verses || !d.verses.length) throw new Error("empty");
      const keep = { verses: d.verses.map(v => ({ chapter: v.chapter, verse: v.verse, text: v.text })) };
      const all = LS.get(PASSAGE_KEY, {}); const keys = Object.keys(all);
      if (keys.length > 40) delete all[keys[0]];
      all[q] = keep; try { LS.set(PASSAGE_KEY, all); } catch {}
      show(keep);
    })
    .catch(() => {
      const el = document.getElementById("passage");
      if (el) el.innerHTML = `<p class="muted">Couldn't load this passage right now.</p><p>${ext(bg, "Read it on Bible Gateway →", "btn btn-red")}</p>`;
    });
  return false;
};

/* ---------- Connect: our team and what we value (from content/app.json) ---------- */
function teamAndValues() {
  const { staff = [], values = [] } = state.app;
  const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  return `${values.length ? `<section class="section"><div class="section-head"><h2>What We Value</h2></div>
      <div class="value-list">${values.map((v, i) => `<div class="value"><span class="vn">${String(i + 1).padStart(2, "0")}</span>
        <div><strong>${esc(v.name)}</strong><p>${esc(v.text)}</p>${v.ref ? `<small>${scriptureLinks(v.ref)}</small>` : ""}</div></div>`).join("")}</div></section>` : ""}
    ${staff.length ? `<section class="section"><div class="section-head"><h2>Our Team</h2></div>
      <div class="team">${staff.map((p, i) => `<div class="person"><span class="avatar a${i % 4}">${esc(initials(p.name))}</span><strong>${esc(p.name)}</strong><small>${esc(p.role)}</small></div>`).join("")}</div></section>` : ""}`;
}

/* ---------- Home: the newest message ---------- */
function latestMessageCard() {
  const idx = sermonIndex();
  const m = [...idx.messages].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
  if (!m) return "";
  return `<section class="section"><div class="section-head"><h2>Latest Message</h2><a href="#/watch">All messages</a></div>
    <a class="latest" href="#/watch/m/${esc(m.id)}">
      <span class="li-img"><img src="${thumb(m.id).replace("mqdefault", "hqdefault")}" alt="" loading="lazy">${playIcon}</span>
      <span class="li-txt"><small>${esc([m.series, shortDate(m.date)].filter(Boolean).join(" · "))}</small><strong>${esc(m.title)}</strong>
        ${m.summary ? `<span>${esc(m.summary)}</span>` : ""}</span></a></section>`;
}

/* ---------- My Hope: devotional days read over the last 12 weeks ---------- */
function activityChart() {
  const days = new Set();
  Object.values(allProgress()).forEach(pr => Object.values(pr.done || {}).forEach(d => days.add(d)));
  if (!days.size) return "";
  const end = new Date(todayISO() + "T12:00:00");
  const start = new Date(end); start.setDate(end.getDate() - end.getDay() - 7 * 11);
  const cells = [];
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    cells.push(`<i class="${days.has(iso) ? "on" : ""}${iso === todayISO() ? " today" : ""}" title="${iso}"></i>`);
  }
  const recent = [...days].filter(d => d >= start.toISOString().slice(0, 10)).length;
  return `<div class="activity"><div class="row-between"><p class="eyebrow" style="margin:0">Last 12 weeks</p><small class="muted">${recent} day${recent === 1 ? "" : "s"} in the Word</small></div>
    <div class="heat">${cells.join("")}</div></div>`;
}

/* ---------- Give: a calendar reminder to give ---------- */
window.openGiveReminder = () => {
  openSheet(`<h3>Giving reminder</h3>
    <p class="muted">Adds a repeating reminder to your calendar with a link to give online.</p>
    <div class="field"><span>How often?</span><div class="pill-choice" id="giveFreq">
      ${[["weekly", "Every Sunday"], ["twice", "1st & 15th"], ["monthly", "Monthly (1st)"]].map(([v, l], i) => `<label><input type="radio" name="gf" value="${v}" ${i === 0 ? "checked" : ""}><span>${l}</span></label>`).join("")}
    </div></div>
    <label class="field"><span>Time</span><input type="time" id="giveTime" value="09:00"></label>
    <button class="btn btn-red btn-block" onclick="addGiveReminder()">Add to my calendar</button>
    <p class="muted fine">You can change or delete it in your calendar any time.</p>`);
};
window.addGiveReminder = () => {
  const freq = (document.querySelector("#giveFreq input:checked") || {}).value || "weekly";
  const [h, m] = (document.getElementById("giveTime").value || "09:00").split(":").map(Number);
  const start = new Date(); start.setHours(h, m, 0, 0);
  if (freq === "weekly") { while (start.getDay() !== 0 || start < new Date()) start.setDate(start.getDate() + 1); }
  else { const days = freq === "twice" ? [1, 15] : [1]; while (!days.includes(start.getDate()) || start < new Date()) start.setDate(start.getDate() + 1); }
  const rrule = freq === "weekly" ? "FREQ=WEEKLY;BYDAY=SU" : freq === "twice" ? "FREQ=MONTHLY;BYMONTHDAY=1,15" : "FREQ=MONTHLY;BYMONTHDAY=1";
  const g = state.app.giving;
  downloadIcs("hope-giving-reminder", makeIcs({ title: "Give to Hope", start, minutes: 15, rrule, alarmMinutes: 0, url: g.onlineUrl,
    description: `Give online: ${g.onlineUrl}\nOr text any amount to ${g.textNumber}.` }));
  closeSheet(); toast("Opening your calendar…");
};

/* ---------- Add to Home Screen tip (until the App Store app is out) ---------- */
let installEvent = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvent = e; if (location.hash.startsWith("#/home") || !location.hash) route(); });
function installTip() {
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone || LS.get("hcc-install-dismissed", false)) return "";
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (!ios && !installEvent) return "";
  const share = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
  return `<section class="section" style="padding-top:8px"><div class="install-tip">
    <img src="assets/apple-touch-icon.png" alt="">
    <div><strong>Put Hope on your Home Screen</strong>
      <small>${ios ? `In Safari, tap ${share} Share, then <b>Add to Home Screen</b>.` : "Open it like any other app, right from your phone."}</small>
      ${ios ? "" : `<button class="btn btn-red" style="margin-top:8px;padding:8px 16px;font-size:12px" onclick="installApp()">Install</button>`}</div>
    <button class="x" onclick="dismissInstall()" aria-label="Dismiss">×</button></div></section>`;
}
window.installApp = async () => { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice.catch(() => {}); installEvent = null; route(); };
window.dismissInstall = () => { LS.set("hcc-install-dismissed", true); route(); };
