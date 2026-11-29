# AGENTS.md — WedPlatform

- Static site (GitHub Pages) + one Google Apps Script backend (`apps-script/Code.gs`). No build step.
- Local preview: `python serve.py` → http://localhost:8090 (serves 404.html like GitHub Pages so short links `/<slug>` work; demo mode while `PLATFORM.BACKEND_URL` is empty).
- Payments: Billplz (default, `bp*` functions; X Signature = HMAC-SHA256 of sorted key+value joined by `|`) or ToyyibPay (`tp*`). Gateway chosen by `gateway_()`.
- Seating (Majlis Prestige, flag `seating`): engine in `app/seating.js` between SEAT-ENGINE-START/END is copied VERBATIM into Code.gs — edit seating.js, then re-copy (test asserts identical). Server actions: seating, seatCheckin, seatWalkin, alerts (ushers+admin), setSeating, setGuestSeat (admin). Alerts cursor = last event timestamp (inclusive) + client de-dupe by id. iPad app: `app/concierge.html/js` (vars prefixed `--k-` because the wedding theme overwrites `--gold`, `--ink`, `--serif`).
- Media: if Apps Script has `MEDIA_BASE` + `MEDIA_SECRET`, photoInit returns a signed R2 upload (HMAC "put|key|mime|size|exp"); phone uploads to `edge/worker.js` `/media/*`, then calls photoDone. Else Google Drive (legacy). Display via `WP.media.thumb/viewer` (boot.js). Test pattern: `_r2_test.html` imports `edge/worker.js` with an in-memory R2 mock.
- Links/domains: slug = couple's chosen link name (`checkSlug_`, `RESERVED_SLUGS_` — keep in sync with site.js `RESERVED`). Domain rights per plan in `PLANS_[].domains` and `platform-config.js` `PLANS[].domains`. Subdomains/own domains are served by `edge/worker.js` (injects `<meta name="wp-tenant">`, read by boot.js).
- Wedding app lives in `app/`; every page needs `?w=<slug>`. `app/boot.js` loads config, applies theme, then loads the page scripts listed in its `data-scripts` attribute and fires `wp-ready` (inline page scripts must listen for it).
- `boot.js` namespaces localStorage keys starting with `wedding_` per wedding (except `wedding_lang`, `wedding_device_id`).
- Slugs starting with `demo` are served from localStorage (`wp_demo_tenants`) / `PLATFORM.DEMO_WEDDING`.
- Brand: MAJLISORA (mark "Dwi Gerbang" in `site.js` MARK + `assets/majlisora-mark.svg`; concepts in `Desktop/Devin/Majlisora-Strategy/brand`). Tagline: "Majlis anda, tersusun indah." / "Your majlis, beautifully in order."
- Plans: kenangan (album only, `invite:false` → main link redirects to photos.html) / majlis / pro; legacy ids asas/premium/platinum map via `LEGACY_PLANS`. Features in `platform-config.js` (`PLANS[].flags`, UI) and `Code.gs` (`PLANS_`, enforcement + prices). Keep both in sync. UI hides `[data-feature=x]` when the plan lacks it; pages with `<body data-requires=x>` show a locked message.
- Sales site language: `<span lang="ms">`/`<span lang="en">` pairs + `Site.L({ms,en})`; pages re-render dynamic text on the `langchange` event. Never call `Site.decorate(document)` from a `langchange` handler (decorate on a sub-element is fine).
- Themes: 30 in `app/themes.js`; ids must also be listed in `THEME_IDS_` in `Code.gs`.
- Theme colours: app CSS uses `var(--jade)` etc. via `color-mix()`; add new colours as variables, not literals.
- Backend tests: write a throwaway `_gs_test.html` that loads Code.gs with mocked Google services (pattern used before: SpreadsheetApp/Drive/Cache/Mail/UrlFetch mocks + JS MD5) and run it with headless Chrome; delete afterwards.
- Don't edit files with PowerShell `Set-Content` / inline `python -c` containing quotes — use the edit tool or a temp .py file (UTF-8).
