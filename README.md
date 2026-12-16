# Hope Community Church App

**Live app:** https://hopemidland.netlify.app · **Editor:** https://hopemidland.netlify.app/admin

An installable web app (PWA) styled to match hccmidland.com. People add it to their phone's home screen and it opens full screen like a regular app.

## Making edits once it's live

| What | How |
|---|---|
| **Devotionals** | Go to `your-site/admin`, sign in with GitHub, click **New Devotional**, write, click **Publish**. Live in about a minute. Future dates stay hidden until that day. |
| **Announcements, current series, past series** | `your-site/admin` → **Announcements & Sermons** → edit → **Publish**. |
| **Service times, groups, next steps, staff, giving info** | On github.com, open `content/app.json`, click the pencil, edit the text, click **Commit changes**. |
| **New sermons** | Nothing to do. The app shows the newest YouTube uploads automatically. |
| **Design changes** | Ask Claude. |

Every change is saved in GitHub's history, so anything can be undone.

To let another staff member edit: they create a free GitHub account, then on GitHub open the repo → **Settings → Collaborators → Add people**.

## One-time setup

### 1. GitHub (stores the app's files)
1. Create a free account at github.com.
2. Click **+ → New repository**. Name it `hope-app`. Private is fine. Click **Create repository**.
3. On the next page click **uploading an existing file**. Open this app's folder in Finder, select everything inside it (Cmd+A), and drag it onto the page. Click **Commit changes**.
4. (Already done: `admin/config.yml` points to `HCCMidland/hope-app`. If you name the repository differently, change it there.)

### 2. Netlify (puts the app online)
1. Go to netlify.com and **Sign up with GitHub**.
2. **Add new site → Import an existing project → GitHub** → pick `hope-app`.
3. Leave the settings as they are (they come from `netlify.toml`) and click **Deploy**.
4. Your app is live at an address like `something.netlify.app`. Under **Domain management** you can rename it or use `app.hccmidland.com`.

### 3. Connect the editor's sign-in
1. On GitHub: your profile picture → **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Application name: `Hope App Editor`
   - Homepage URL: your Netlify address
   - Authorization callback URL: `https://api.netlify.com/auth/done`
2. Click **Register application**, then **Generate a new client secret**. Keep this page open.
3. On Netlify: your site → **Site configuration → Access & security → OAuth → Install provider → GitHub**. Paste the Client ID and Client Secret. Save.
4. Go to `your-site/admin` and click **Login with GitHub**.

Keep the client secret private. Only paste it into Netlify.

## Files
- `content/devotionals/` — one file per devotional (written by the editor)
- `content/updates.json` — announcements and sermon series (written by the editor)
- `content/app.json` — church info, groups, staff, giving
- `scripts/build.js` — Netlify runs this to combine the devotionals for the app
- `admin/` — the editor

The three starter devotionals are samples. Delete or rewrite them in the editor.

## App Store / Google Play (later)
The same app can be wrapped as a native app with PWABuilder (pwabuilder.com). That needs an Apple Developer account ($99/yr) and a Google Play account ($25 one-time).
