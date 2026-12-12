# Analytics & tracking runbook

What is tracked, what still needs a console click, and how to build the report.

## Status

| Piece | State | Where |
|---|---|---|
| GA4 (G-GS0QJGE7EN), SPA page views | ✅ in code | `index.html`, `src/components/AnalyticsRouteTracker.jsx` |
| Conversions: `generate_lead`, `whatsapp_click`, `phone_click` | ✅ in code | `src/lib/submitLead.js`, `src/lib/clickTracking.js` |
| Funnel: `package_view` → `shortlist_add` → `quote_click` | ✅ in code | `src/lib/analytics.js` |
| Consent Mode v2 + banner | ✅ in code | `src/lib/consent.js`, `src/components/ConsentBanner.jsx` |
| Lead attribution (UTMs, gclid, fbclid, referrer, landing page) | ✅ in code | `src/lib/attribution.js` |
| Meta Pixel 814339692478366 + consent | ✅ in code | `index.html` |
| Meta Conversions API (server-side Lead, deduplicated) | ⚙️ code ready, needs Apps Script setup | [`integrations/apps-script/`](../../integrations/apps-script/SETUP.md) |
| Microsoft Clarity | ⏳ needs project id in `VITE_CLARITY_ID` | `src/lib/clarity.js` |
| Search Console verification | ⏳ needs token in the commented `<meta>` in `index.html` | `index.html` |
| Duplicate GTM pixel 1414409276720807 | ⏳ delete in GTM | GTM-WZWV7ZQ7 |
| Looker Studio report | ⏳ build once data flows (below) | — |

Nothing fires on `localhost`. To test a production build locally, run
`localStorage.setItem('tg_analytics_force','1')` and reload.

## Deploy notes

- Run `npm run build` and upload the **whole** `dist/` folder, **including `dist/.htaccess`**.
  It carries the updated Content-Security-Policy. Without it the browser blocks Clarity and
  some GA4 requests.
- `sitemap.xml` on the server is **not** in this repo. Do not delete it when replacing
  files.
- Hard-refresh the live site after deploying. The PWA service worker can serve the old build
  for one visit.

## Console steps: do these BEFORE the deploy

GA4 only reports event parameters that are registered as custom dimensions, and **only
from the moment they are registered**. Data sent earlier stays unreadable, so register
them before the build goes live.

**1. GA4 custom dimensions.** analytics.google.com → Admin → *Custom definitions* →
*Create custom dimension*. Scope: **Event**, one per row:

| Dimension name | Event parameter | Used by |
|---|---|---|
| Form name | `form_name` | `generate_lead`: which of the 6 forms |
| CTA source | `source` | `whatsapp_click`, `phone_click`: which button |
| Package name | `packageName` | funnel events |
| Package category | `category` | `package_view` |
| Quote method | `method` | `quote_click` |
| Shortlist type | `type` | `shortlist_add` |

**2. GA4 key events.** Admin → *Key events* → *New key event* → type the name exactly:
`generate_lead`, `whatsapp_click`, `phone_click`. You can create them by name now, without
waiting for the events to appear.

**3. GTM duplicate pixel.** tagmanager.google.com → GTM-WZWV7ZQ7 → Tags → the tag that fires
pixel `1414409276720807` → ⋮ → Delete → Submit → Publish.

**4. Meta CAPI.** Follow [integrations/apps-script/SETUP.md](../../integrations/apps-script/SETUP.md).

## After the deploy: verify (15 minutes)

1. **GA4 Realtime.** Open the live site in a private window. Within about 30 seconds you
   should appear under Reports → Realtime. Click a WhatsApp button and `whatsapp_click`
   should show with its `source`.
2. **DebugView** (exact parameters). Install the "Google Analytics Debugger" extension,
   then Admin → DebugView. Submit a form with a fake name: `generate_lead` should carry
   `form_name`, and **no name, phone or email**.
3. **Meta.** Events Manager → Test events, with *Accept all* clicked: PageView and Lead
   (Browser + Server, deduplicated).
4. **Sheet.** Open the site with `?utm_source=test&utm_medium=qa&utm_campaign=runbook`,
   browse two pages, then submit a form. The new row carries those values. This needs the
   attribution columns from the Apps Script SETUP.md, step 5.
5. **Consent.** Clear site data, click *Only necessary*, then submit a form: no Lead appears
   in Meta Test events.

## Phase 4: Looker Studio report

**Connectors.** Use only free, native ones:

| Data | Connector | Note |
|---|---|---|
| Traffic + conversions | **Google Analytics** | property that owns G-GS0QJGE7EN |
| Every lead, with attribution | **Google Sheets** | the leads sheet. **Holds personal data: see Sharing** |
| Organic search | **Search Console** | after verification; "Site impression" table for queries, "URL impression" for landing pages |
| Meta Ads spend | not free | Supermetrics' trial on this account expired on 2026-10-10. Until a paid connector is chosen, read spend in Ads Manager. |

lookerstudio.google.com → *Blank report* → add the first three data sources.

**Page 1: Overview** (GA4; date control default "Last 28 days", compare to previous period)

- Scorecards: *Active users*, *Sessions*, plus three *Event count* cards, each with a
  chart filter **Event name = generate_lead** / **whatsapp_click** / **phone_click**.
- Time series: Event count by Date, breakdown dimension *Event name*, filtered to those
  three events.
- Table: *Session default channel group* × Sessions × the `generate_lead` count. This shows
  which channels bring leads, not just visits.

**Page 2: Leads** (Google Sheet, the source of truth)

- Scorecard: Record Count (= leads).
- Bar charts: leads by `formName`, by `utmSource`, by `utmCampaign`, by `pagePath`.
- Time series: Record Count by `submittedAt`. Set the field type to Date & Time in the data
  source.
- Leads with no `utmSource` and no `referrer` are direct or untagged. Tag every ad link with
  UTMs to keep that bucket small.

**Page 3: Package funnel** (GA4)

- Table: dimension *Package name*; metrics: Event count filtered to `package_view`,
  `shortlist_add` and `quote_click`. Add one chart per step, or a pivot with *Event name*
  as the column dimension.
- Use it to spot packages with many views and few quote clicks. Those need better pricing,
  copy or photos.

**Page 4: SEO** (Search Console, after verification)

- Query table: Query × Clicks × Impressions × CTR × Average position.
- Landing page table: the same, by *Landing page*.

**Behaviour.** Clarity has no Looker connector. Put a text box with a link to the Clarity
dashboard (heatmaps and recordings) on Page 1.

**Sharing.** The Sheet source contains names, phones and emails. In Looker Studio the data
source uses *owner's credentials* by default, so **anyone you share the report with can
see those rows**. Share only with staff who handle leads. For a wider audience, build that
page from GA4 only.

**Schedule.** Share → *Schedule delivery*: a PDF every Monday at 09:00 to the owner.
