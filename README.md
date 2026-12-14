# MAJLISORA — *Majlis anda, tersusun indah.* · *Your majlis, beautifully in order.*

Bilingual (BM / EN) site that sells the wedding system to couples: landing page → checkout (**Billplz**: FPX / card /
e-wallet) → automatic confirmation email → 5-step setup (incl. **their own link name**) → the couple's wedding site is
live instantly → guests RSVP at e.g. `…/majlisora/aiman-sofea`.

## What's inside
| File | Purpose |
|---|---|
| `index.html` | Landing page (value, 30 themes, how it works, wedding link options, pricing, comparison, FAQ) |
| `checkout.html` | Choose plan (+ own-domain add-on for Majlis) → Billplz |
| `thankyou.html` | Payment return page (Billplz or ToyyibPay) → link to setup |
| `setup.html` | Couple, event, theme, contacts, **link name & domain** → wedding provisioned |
| `owner.html` | Your seller dashboard: revenue, orders, weddings, **domain requests**, email log |
| `terms.html` | Terms, PDPA privacy, refund policy — template, fill in your business details |
| `404.html` | Short-link router: `<site>/<link-name>[/album|/rsvp|/pass|/usher|/dashboard]` |
| `platform-config.js` | Brand, prices, plan features, domain settings, backend URL |
| `app/` | The wedding app used by every couple (`?w=<link-name>`) |
| `apps-script/Code.gs` | Backend for everything (platform + all weddings) |
| `edge/` | Cloudflare worker for subdomains & couples' own domains (later, once you own majlisora.com) |
| `serve.py` | Local preview that behaves like GitHub Pages (`python serve.py` → http://localhost:8090) |

## Wedding links & domains
## Plans (pilot prices, Dec 2026)
| Plan | Price | What's inside | Link options |
|---|---|---|---|
| **Kenangan** | RM129 | Guest album (photos & videos, table QR), hall-screen slideshow, approval, QR cards. Main link opens the **album**. | `<site>/aiman-sofea` |
| **Majlis** | RM249 | + invitation (30 themes), RSVP time slots, WhatsApp pass & reminders, hub (menu, plan, programme, story) | + `aiman-sofea.majlisora.com` (once `SUBDOMAIN_ROOT` is set) · own domain = RM79 add-on |
| **Majlis Pro** | RM449 | + Usher App, live dashboard & recommended actions, music from iPad | + own domain included (1 year) |
| **Majlis Prestige** | RM899 | + **Prestige Check-in**: iPad scans the guest's QR pass → arrived + table decided instantly (VIP/family pins, zones, parties kept together), VIP arrival alerts, table on the guest's pass, Seating tab for the planner | same as Pro |
| Planner Studio | RM199 / month | Sold by WhatsApp during the pilot (5 active events) | |

Prices/features live in `platform-config.js` (`PLANS`) **and** `Code.gs` (`PLANS_`) — keep both in sync.
Old plan ids (asas / premium / platinum) still open: they map to majlis / majlis / pro.

Passes and reminders always use the best active address (own domain → subdomain → app link). Old links keep working.

---

## Go live — step by step

### 1. Website on GitHub Pages (free)
1. github.com → **New repository** → name `majlisora` → Public → Create.
2. **Add file → Upload files** → drag in everything in this folder **except** files starting with `_` → Commit.
3. **Settings → Pages** → Source: *Deploy from a branch* → `main` / `/ (root)` → Save.
4. After ~1 minute your site is `https://<github-user>.github.io/majlisora/` (demo mode until step 3).

### 2. Backend on Google Apps Script (free)
1. Google Drive → **New → Google Sheets** → name it `MAJLISORA Platform`.
2. **Extensions → Apps Script** → delete the sample code → paste all of `apps-script/Code.gs` → 💾 Save.
3. ⚙️ **Project Settings → Script properties** → add:
   | Property | Value |
   |---|---|
   | `BRAND` | `MAJLISORA` |
   | `OWNER_EMAIL` | your email (sale + domain-request notifications) |
   | `BILLPLZ_SECRET` | Billplz **API Secret Key** (step 4) |
   | `BILLPLZ_XSIGN` | Billplz **X Signature Key** (step 4) |
   | `BILLPLZ_SANDBOX` | `1` while testing, `0` when live |
4. Editor → choose **`platformSetup`** → **Run** → allow permissions. The log shows your **OWNER_KEY** (seller
   dashboard login) and "Billplz collection: …".
5. **Deploy → New deployment** → ⚙️ *Web app* → Execute as **Me**, Who has access **Anyone** → Deploy → copy the
   **Web app URL** (`…/exec`).
6. Run **`installPlatformTriggers`** once (hourly WhatsApp reminders + daily follow-up emails).

> After any later change to `Code.gs`: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (same URL).

### 2b. Photo & video storage — Cloudflare R2 (recommended before selling Kenangan)
Without this, photos go to Google Drive (15 GB per account ≈ 7 big weddings). With it, photos/videos upload straight
from guests' phones to R2 (≈ RM3 per event for 2 years, no bandwidth fees). No command-line tools needed:
1. **cloudflare.com** → sign up (free) → **R2** → add a payment method (R2 needs a card on file; first 10 GB/month free)
   → **Create bucket** → name `majlisora-media`.
2. **Workers & Pages → Create → Worker** → name `majlisora-edge` → **Deploy** → **Edit code** → replace everything with
   the contents of `edge/worker.js` → **Deploy**.
3. Worker → **Settings → Bindings → Add → R2 bucket**: variable name `MEDIA`, bucket `majlisora-media`.
4. Worker → **Settings → Variables and Secrets**: add **Secret** `MEDIA_SECRET` = a long random password
   (e.g. 40 random letters/digits). Also add text variables `ORIGIN` (your github.io URL), `BACKEND_URL` (Apps Script URL), `ROOT_DOMAIN` = `majlisora.com`.
5. Copy the worker address, e.g. `https://majlisora-edge.<your-name>.workers.dev`.
6. Apps Script → Script properties: `MEDIA_BASE` = that address, `MEDIA_SECRET` = the same password → **Deploy → New version**.
7. Test: open any wedding's album, upload a photo → it appears in R2 → approve it in the dashboard → it shows on the hall screen.

(With Node.js installed you can instead run the commands at the top of `edge/wrangler.toml`.)

### 3. Connect the site to the backend
Edit `platform-config.js` on GitHub (✏️) → `BACKEND_URL: 'https://script.google.com/macros/s/…/exec'` → Commit.
The yellow "Demo mode" notice disappears from checkout.

### 4. Billplz — test first (sandbox)
1. Register a free sandbox account at **https://www.billplz-sandbox.com** (any email; no documents needed).
2. **Settings → Keys & Integration**: copy the **API Secret Key**, then **enable X Signature** and copy the
   **X Signature Key**. Put both in the script properties (step 2.3), `BILLPLZ_SANDBOX = 1`.
3. Run `platformSetup` again → it creates the "MAJLISORA Wedding Packages" collection automatically.
4. Buy any plan on your site → pay with the sandbox bank simulator → you should land on "Payment successful", receive
   the emails, finish setup, and see the order in `owner.html`.

### 5. Billplz — go live (real money)
1. Register at **https://www.billplz.com** → choose a plan → submit verification: **SSM registration** (enterprise is
   fine), owner IC, business bank account, and your website (`terms.html` must show your real business name,
   address and contact). Approval usually takes a few working days.
2. Copy the **live** API Secret Key and X Signature Key → replace `BILLPLZ_SECRET` / `BILLPLZ_XSIGN`,
   set `BILLPLZ_SANDBOX = 0`, **delete** `BILLPLZ_COLLECTION`.
3. Run `platformSetup` (creates the live collection) → **Deploy → New version**.
4. Do one real RM purchase yourself and refund it from the Billplz dashboard.

Security: Billplz notices are verified with the X Signature (HMAC-SHA256 over the sorted fields) and the thank-you
page double-checks the bill with the Billplz API. Prices come from `Code.gs` (`PLANS_`, `DOMAIN_ADDON_PRICE`).
ToyyibPay still works as a backup: set `TOYYIBPAY_SECRET` (+ `PAYMENT_GATEWAY = toyyibpay` to force it).

### 6. Later: your own domain majlisora.com + subdomains + couples' domains (Cloudflare, free plan)
1. Buy `majlisora.com` (e.g. Exabytes / Shinjiru; `.my` needs a Malaysian registrant) → add it to **Cloudflare** → change
   the nameservers at your registrar to Cloudflare's.
2. Cloudflare DNS: `AAAA @ 100::`, `AAAA www 100::`, `AAAA * 100::` — all **Proxied**.
3. Edit `edge/wrangler.toml` (ORIGIN = your github.io URL, BACKEND_URL, ROOT_DOMAIN) →
   in the `edge` folder run `npx wrangler login` then `npx wrangler deploy`.
4. `platform-config.js`: `PUBLIC_HOST: 'majlisora.com'`, `SUBDOMAIN_ROOT: 'majlisora.com'` → Commit.
   Script properties: `SUBDOMAIN_ROOT = majlisora.com`, `CALLBACK_URL = https://majlisora.com/billplz-callback` → New version.
5. Now `majlisora.com/aiman-sofea` and `aiman-sofea.majlisora.com` both work; github.io links keep working too.

**Connecting a couple's own domain** (shown in `owner.html → Domain sendiri`):
register it (or the couple adds it to *your* Cloudflare account) → add the domain to Cloudflare → DNS `AAAA @ 100::` and
`AAAA www 100::` (Proxied) → Workers Routes: `domain.com/*` and `www.domain.com/*` → `majlisora-edge` →
press **Aktifkan** → the couple is emailed and all passes/reminders switch to their domain.
Budget ≈ RM50–90/year per `.com`/`.my` domain — covered by the RM79 add-on / Majlis Pro price.

---

## Prices, plans & features
Edit **both** `platform-config.js` (what buyers see) and `Code.gs` (`PLANS_`, `DOMAIN_ADDON_PRICE` — what is charged).

## Email automation (Gmail via Apps Script, in the buyer's language)
Payment received · new sale (you) · domain request (you) · wedding live · domain live · setup reminder after 24 h ·
checklist 7 days before · congratulations the day after.

## Limits & when to upgrade
| Limit (free Gmail) | Upgrade |
|---|---|
| ~100 emails/day | Google Workspace: 1,500/day |
| 15 GB Drive for all albums (without R2) | Set up R2 (step 2b) |
| "Download all photos" ZIP for couples on R2 | Coming with Memories v2 (PRD KEEP-3); until then photos open/download one by one |
| Apps Script answers POSTs with a redirect; Billplz may mark some callbacks "failed" and retry | harmless (payments are double-checked on the thank-you page); set `CALLBACK_URL` to the edge relay (step 6) to get clean 200s |

## Majlis Prestige — QR check-in & automatic seating
- **Planner (dashboard → Seating):** generate a table plan (tables, seats, VIP tables, family tables per side), fine-tune zones/sides, save.
  Mark VIPs and pin VIPs/family to tables; everyone else is seated automatically at the scan. Live floor shows every table filling up.
- **Entrance (iPad → `app/concierge.html?w=<link-name>`, or dashboard → Live → Prestige Check-in):** pair the iPad once (Settings → Usher devices),
  tap *Mulakan Imbasan*, scan the QR on each guest's pass (camera, or a USB/Bluetooth QR scanner). The table appears instantly — predicted on
  the iPad, confirmed by the server. Adjust pax with −/+, search by name for guests without a pass, register walk-ins.
- **Seating rules (`app/seating.js`, copied verbatim into `Code.gs`):** pinned table → keep table on re-scan → matching zone & side →
  general → any non-VIP → any; inside a tier fill started tables first, tightest fit. Seats are held for pinned guests. A party never splits;
  if no table fits, the fullest-fitting table is flagged "+N chairs" and the team is alerted.
- **Alerts:** VIP arrivals and "extra chairs" appear on every iPad and on the dashboard within seconds.
- **Guests:** the reception pass shows a QR; after check-in it shows *MEJA 12*.

## Wedding music from an iPad (Majlis Pro & Prestige)
- **Laptop at the sound system:** open `app/audio.html?w=<link-name>` (Chrome/Edge), log in to the dashboard on that laptop once
  (or pair it as an usher device), press *Mulakan Konsol*, choose the music folder. Songs play from the laptop — nothing is uploaded.
  Assign a song to each moment (Ketibaan pengantin, Persandingan, Potong kek…). Connect the laptop to the speakers by cable/HDMI/Bluetooth.
- **iPad:** scan the QR on the console (or open `app/remote.html` and type the 6-digit code). Big play/pause/next, volume,
  *Mod Ucapan* (lowers music for speeches/doa), *Fade keluar*, one-tap moments, search & queue any song. Several iPads can join.
- **Usher App → Music tab:** any paired usher tablet can take over the music. It joins the laptop automatically
  (the console shares its code with the backend: actions `setMusicCode` / `musicCode`).
- **Spotify:** not supported — Spotify's Developer Terms forbid commercial streaming integrations, DJ-style crossfades and public
  performance, and new apps are limited to 5 Premium test users. Couples use their own downloaded/purchased files.
- **How it connects:** a real-time "live room" on the edge worker (`/live/<wedding>-<code>`, Cloudflare Durable Object). The laptop and
  iPad can be on different networks (venue Wi-Fi + phone hotspot). Requires deploying the worker with Wrangler (see *Deploy the edge worker*).

## Prestige = English & premium
- Plans with `english: true` (Majlis Prestige) are shown in English in every site language, and that wedding's staff screens
  (Prestige Check-in, Usher App, Audio Console, Music Control) use English (`WEDDING.staffLang`). Guest pages keep the couple's language choice.
- Staff screens share `app/stage.css` (glass panels, gold hairlines, layered shadows); the music block is `app/music-remote.js/.css`.

## Launch offer — Pasangan Perintis
- First **20 paid** orders get **40% off** the plan price (domain add-on not discounted): Kenangan RM77 · Majlis RM149 · Majlis Pro RM269 · Prestige RM539.
- Enforced by the backend (`PROMO_` in Code.gs, keep `PROMO` in platform-config.js in sync). `?action=plans` returns `promo.left`; the site shows places left.
  Orders store `promo` and `listPrice`. Switch off any time: script property `PROMO_OFF = 1`.

## Languages
- English and Bahasa Melayu are written by hand. The picker (site nav, invitation, album, guest pass) also offers 13 auto-translated
  languages (中文, தமிழ், Indonesia, العربية, ไทย, Tiếng Việt, 日本語, 한국어, हिन्दी, Français, Deutsch, Español) via Google's page
  translator — loaded only when a visitor picks one (`translate.js`).
- Default for first-time visitors = device/browser language: Malay → BM, everything else → English; a visitor whose device is in one of
  the auto languages is offered it once.

## Couple onboarding
- Dashboard → **Getting started**: step-by-step checklist (preview, share on WhatsApp, groups, RSVPs, content, table plan, QR cards,
  ushers, music, hall screen) that ticks itself off; filtered by plan. Can be hidden and brought back in Settings.

## Website measurement (GA4)
- Set `GA4_ID` in platform-config.js (e.g. G-XXXXXXXXXX). `analytics.js` then sends: view_pricing, view_demo, select_package, begin_checkout,
  purchase (value in MYR, once per order), whatsapp_enquiry, ora_open. No names, phones, emails or guest data are sent.
- Product video: set `DEMO_VIDEO` (YouTube id) and it appears in the "Cuba sendiri" section.

## Help assistant — Ora
- `assistant.js` (chat widget + matching) and `assistant-kb.js` (answers). On index, checkout, thankyou, setup, terms and the couple's dashboard.
- Curated answers only (no AI guessing): BM & English, casual spellings, small typos; buttons to the right section, the plan quiz, checkout or WhatsApp.
- Questions it couldn't answer and "not helpful" votes go to the **Questions** sheet (backend action `askLog`). Review it weekly and add answers to `assistant-kb.js`.
- Prices in answers come from platform-config (and the live offer), so they never go out of date.

## Plan recommender
On the landing page (*Bantu saya pilih pakej* / *Tidak pasti?* under pricing): 4 questions → the right plan with reasons and a checkout button.

## Deploy the edge worker (needed for live music rooms)
Durable Objects can't be added from the Cloudflare dashboard editor, so deploy once from this PC:
1. Install **Node.js LTS** from https://nodejs.org (Windows installer, all defaults). Re-open PowerShell.
2. `cd C:\Users\1000338700\Desktop\Devin\WedPlatform\edge`
3. `npx wrangler login` → a browser opens → **Allow**.
4. `npx wrangler deploy` → it uploads `worker.js`, keeps your R2 bucket & `MEDIA_SECRET`, adds the live rooms and the majlisora.com routes.
5. Check: `https://majlisora.com/` still opens and photos still upload. Later worker changes: just run step 4 again.

## Languages & themes
- BM | EN toggle on every sales page; the order remembers the language for emails. `Site.L({ ms, en })` in JS.
- 30 themes in `app/themes.js` (Simple · Premium · Timeless). New theme ⇒ also add its id to `THEME_IDS_` in `Code.gs`.
