// Netlify build step: combines content/devotionals/*.json (one file per
// devotional, written by the editor at /admin) into content/devotionals.json,
// which the app reads.
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "content", "devotionals");
const devos = [];
for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    d.id = path.basename(file, ".json");
    d.date = String(d.date || "").slice(0, 10);
    if (String(d.title || "").trim() && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) devos.push(d);
    else console.warn(`Skipping ${file}: needs a title and a date`);
  } catch (e) {
    console.warn(`Skipping ${file}: ${e.message}`);
  }
}
devos.sort((a, b) => b.date.localeCompare(a.date));
fs.writeFileSync(path.join(__dirname, "..", "content", "devotionals.json"), JSON.stringify(devos, null, 2) + "\n");
console.log(`Built content/devotionals.json with ${devos.length} devotionals`);
