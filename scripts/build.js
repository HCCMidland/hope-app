// Netlify build step. The editor at /admin writes one file per devotional plan
// in content/plans/*.json; this combines them into content/plans.json, which the
// app reads. Hidden plans and plans with no days are left out.
const fs = require("fs");
const path = require("path");

const contentDir = path.join(__dirname, "..", "content");
const dir = path.join(contentDir, "plans");
const plans = [];

if (fs.existsSync(dir)) {
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
    try {
      const p = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
      p.id = path.basename(file, ".json");
      p.days = (Array.isArray(p.days) ? p.days : []).filter(d => d && String(d.title || "").trim());
      if (!String(p.title || "").trim()) console.warn(`Skipping plans/${file}: needs a title`);
      else if (!p.days.length) console.warn(`Skipping plans/${file}: needs at least one day`);
      else if (p.published === false) console.warn(`Skipping plans/${file}: hidden (Show this plan is off)`);
      else plans.push(p);
    } catch (e) {
      console.warn(`Skipping plans/${file}: ${e.message}`);
    }
  }
}

plans.sort((a, b) => (a.order ?? 10) - (b.order ?? 10) || a.title.localeCompare(b.title));
fs.writeFileSync(path.join(contentDir, "plans.json"), JSON.stringify(plans, null, 2) + "\n");
console.log(`Built content/plans.json with ${plans.length} plans`);

// ---------------------------------------------------------------------------
// Sermons. Reads each series' YouTube playlist feed and writes
// content/messages.json, one entry per message, so the app can list, search and
// theme individual messages. YouTube's public feed has the newest 15 videos of
// a playlist. If a feed can't be reached, that series keeps its last known list.
const FEED = "https://www.youtube.com/feeds/videos.xml?";

const decodeXml = s => String(s || "")
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)); return m ? decodeXml(m[1]).trim() : ""; };

function parseFeed(xml) {
  return (xml.match(/<entry>[\s\S]*?<\/entry>/g) || []).map(e => ({
    id: tag(e, "yt:videoId"),
    rawTitle: tag(e, "title"),
    date: tag(e, "published").slice(0, 10),
    description: tag(e, "media:description"),
  })).filter(v => v.id);
}

// "Moving Forward // From Fear" -> "From Fear"; "The Real Purpose of Marriage // Colossians 3:18-19"
// -> title "The Real Purpose of Marriage", ref "Colossians 3:18-19".
const fuzzy = s => String(s).toLowerCase().replace(/\bseries\b/g, " ").replace(/^\s*the\s+/, "")
  .replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean).map(w => w.replace(/s$/, "")).join(" ");
const isRef = p => /^(?:[1-3]\s)?[A-Z][a-z]+\.?\s\d+(?::\d+)?(?:\s?[-–]\s?\d+(?::\d+)?)?$/.test(p) || /^\d+:\d+/.test(p);
function cleanTitle(raw, names) {
  const fz = names.filter(Boolean).map(fuzzy);
  const parts = raw.replace(/#\w+/g, "").split(/\s+(?:\/\/|\|)\s+/).map(p => p.trim()).filter(Boolean);
  const isSeries = p => /\bseries$/i.test(p) || fz.includes(fuzzy(p));
  const rest = parts.filter(p => !isSeries(p));
  const title = rest[0] || parts[0] || raw;
  let ref = rest.slice(1).find(isRef) || (isRef(title) ? title : "");
  if (ref === title && rest.length > 1) ref = "";
  return { title, ref: ref === title ? "" : ref };
}

const BOILERPLATE = /^(hope community church exists|join us today|welcome to hope|sunday at hope|0:00)/i;
function summarize(description, rawTitle) {
  const paras = description.split(/\n\s*\n/).map(p => p.replace(/^#\s.*$/gm, "").replace(/\s+/g, " ").trim())
    .filter(p => p && !BOILERPLATE.test(p) && !p.startsWith(rawTitle.slice(0, 20)));
  const first = paras[0] || "";
  return first.length > 260 ? first.slice(0, first.lastIndexOf(" ", 257)) + "…" : first;
}
const speakerOf = d => { const m = d.match(/\bPastor ([A-Z][a-z]+)/); return m ? `Pastor ${m[1]}` : ""; };

async function getFeed(query) {
  const res = await fetch(FEED + query, { headers: { "User-Agent": "Mozilla/5.0 (Hope app build)" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseFeed(await res.text());
}

async function buildMessages() {
  const outFile = path.join(contentDir, "messages.json");
  let previous = [];
  try { previous = JSON.parse(fs.readFileSync(outFile, "utf8")); } catch {}
  const updates = JSON.parse(fs.readFileSync(path.join(contentDir, "updates.json"), "utf8"));
  const app = JSON.parse(fs.readFileSync(path.join(contentDir, "app.json"), "utf8"));
  const uploads = "UU" + String(app.youtube.channelId).slice(2);

  const all = [updates.currentSeries, ...(updates.series || [])].filter(s => s && s.title);
  const seen = new Set();
  const messages = [];
  for (const s of all) {
    const match = String(s.titleMatch || "").trim().toLowerCase();
    if (!s.playlistId && !match) continue;
    try {
      let videos = await getFeed(`playlist_id=${encodeURIComponent(s.playlistId || uploads)}`);
      if (!s.playlistId) videos = videos.filter(v => v.rawTitle.toLowerCase().includes(match));
      videos = videos.filter(v => !/#shorts/i.test(v.rawTitle + " " + v.description.slice(0, 300)));
      for (const v of videos) {
        if (seen.has(v.id)) continue;
        seen.add(v.id);
        messages.push({ id: v.id, ...cleanTitle(v.rawTitle, [s.title, s.titleMatch]), date: v.date, series: s.title,
          speaker: speakerOf(v.description), summary: summarize(v.description, v.rawTitle) });
      }
      console.log(`Messages: ${s.title}: ${videos.length}`);
    } catch (e) {
      const kept = previous.filter(m => m.series === s.title && !seen.has(m.id));
      kept.forEach(m => { seen.add(m.id); messages.push(m); });
      console.warn(`Messages: couldn't read ${s.title} (${e.message}); kept ${kept.length} from last time`);
    }
  }
  messages.sort((a, b) => b.date.localeCompare(a.date));
  fs.writeFileSync(outFile, JSON.stringify(messages, null, 1) + "\n");
  console.log(`Built content/messages.json with ${messages.length} messages`);
}

if (typeof fetch === "function") {
  buildMessages().catch(e => console.warn("Messages: skipped:", e.message));
} else {
  console.warn("Messages: this Node version has no fetch; keeping content/messages.json as it is");
}
