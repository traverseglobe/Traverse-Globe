# Meta Conversions API (server-side leads)

The site already sends each lead to the Google Apps Script Web App bound to the leads
sheet (`src/lib/submitLead.js`). This folder adds the **server half** of Meta tracking:
the same script forwards the lead to the Meta Conversions API (CAPI), so leads lost to
ad blockers, Safari and in-app browsers still reach Meta Ads.

- The browser pixel and CAPI send the **same `event_id`**, so Meta counts each lead once.
- CAPI only fires when the visitor clicked **"Accept all"** on the cookie banner. The
  site attaches a `meta` block to the lead only then, and only on the live domain.
- Name, email and phone are normalised and **SHA-256 hashed inside Apps Script**. Meta
  never receives the raw values.

## What the site now sends

Every lead body gains these optional fields:

| Field | Example | Notes |
|---|---|---|
| `utmSource` `utmMedium` `utmCampaign` `utmContent` `utmTerm` | `facebook` / `paid` / `dubai-dec` | from the landing URL |
| `gclid` / `fbclid` | `Cj0K…` / `IwAR…` | Google / Meta click ids |
| `referrer` | `https://www.google.com/` | external referrer only |
| `landingPage` | `/destinations/international/uae?utm_source=…` | first page of the session |
| `meta` | `{ eventId, eventName, eventTime, eventSourceUrl, clientUserAgent, fbp, fbc }` | **only with ad consent**; for CAPI, not for the sheet |

The existing fields (`name`, `phone`, `email`, `formName`, `pagePath`, …) are unchanged.

## Setup (about 10 minutes)

1. **Create the token.** Go to business.facebook.com → Events Manager → pixel
   **814339692478366** → Settings → *Conversions API* → *Generate access token*. Copy it.
   Treat it like a password: it goes only into Script Properties, never into the repo.
2. **Get a test code.** In the same pixel, open the *Test events* tab and copy the test
   code (`TEST…`).
3. **Add the module.** Open the leads sheet → Extensions → Apps Script. Click **+** → *Script*,
   name it `MetaCapi`, and paste the whole of [`MetaCapi.gs`](MetaCapi.gs).
4. **Set the properties.** Project Settings (gear icon) → *Script Properties* → add:
   - `META_PIXEL_ID` = `814339692478366`
   - `META_CAPI_TOKEN` = the token from step 1
   - `META_TEST_EVENT_CODE` = the code from step 2 (temporary)
5. **Hook it into `doPost`.** In your existing `doPost`, add one line **after** the row is
   appended. A CAPI failure must never cost you a lead:

   ```js
   function doPost(e) {
     var data = JSON.parse(e.postData.contents);
     // ... your existing code that appends the row (unchanged) ...
     try { sendMetaCapiLead(data); } catch (err) { console.error('CAPI: ' + err); }
     // ... your existing return ...
   }
   ```

   *Optional, attribution columns:* if your script writes a fixed list of columns, add
   these headers at the **end** of the header row: `utmSource, utmMedium, utmCampaign,
   utmContent, utmTerm, gclid, fbclid, referrer, landingPage`. Then append the values with
   `row = row.concat(attributionValues(data));`. Put them at the end so the columns your
   QMS already reads keep their positions.
6. **Authorise.** Choose `testMetaCapi` in the function dropdown and click **Run**. Approve the
   "connect to an external service" prompt. The execution log should show
   `{"sent":true,"status":200,…}`, and a **Lead** should appear under *Test events* within a
   minute.
7. **Redeploy.** Deploy → *Manage deployments* → edit the existing deployment → *Version:
   New version* → Deploy. Edit the existing deployment rather than creating a new one, so the
   `/exec` URL stays the same and the site needs no change.
8. **Test end to end** on the live site: Accept all on the banner, then submit a form. Under
   *Test events* you should see **Lead** twice, marked *Browser* and *Server*, and
   "Deduplicated".
9. **Go live.** Delete `META_TEST_EVENT_CODE` from Script Properties. You don't need to
   redeploy, because properties are read on every request.

## Checking it later

- Events Manager → pixel → *Overview* → Lead → *Event deduplication* and *Event match
  quality*. Expect match quality around 6–8 when email and phone are present.
- Apps Script → *Executions* shows `Meta CAPI <status>` errors, if any.
- When Meta retires `v26.0`, set `META_GRAPH_VERSION` (e.g. `v27.0`) in Script Properties.
