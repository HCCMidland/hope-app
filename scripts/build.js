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
