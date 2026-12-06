# Traverse Globe — Itinerary Generator

A free, internal tool for sales agents to build trip quotations, generate
branded PDF itineraries, and send them to customers via **email** or
**WhatsApp** — all powered by Google Sheets + Google Apps Script.

**Cost: ₹ 0.** Runs entirely on free Google services.

---

## How It Works

```
Google Sheet (pricing data)
  ↓ reads
Apps Script Web App (agent UI)
  ├── generates PDF (in-browser via jsPDF)
  ├── sends email (via Gmail)
  └── opens WhatsApp (via wa.me deep link)
```

The agent opens the web app URL, picks hotel/activities/flights from
dropdowns populated by your Sheet, and clicks **Send Email** or
**WhatsApp**. That's it.

---

## Setup (15 minutes, one-time)

### Step 1 — Create the Google Sheet

Create a new Google Sheet and name it **"Traverse Globe Pricing"** (or any
name you prefer). Create these **six tabs** (sheet names must match exactly):

#### Tab: `Hotels`
| Hotel Name | Star Rating | City | Room Type | Price Per Night | Breakfast |
|---|---|---|---|---|---|
| Rove Downtown | 3 | Dubai | Standard | 4500 | Yes |
| Hilton Garden Inn | 4 | Dubai | Deluxe | 7500 | Yes |
| Atlantis The Palm | 5 | Dubai | Imperial Club | 18000 | Yes |

#### Tab: `Activities`
| Activity Name | City | Price Per Person | Duration | Category |
|---|---|---|---|---|
| Desert Safari (Premium) | Dubai | 3500 | 6 hours | Adventure |
| Dhow Cruise Dinner | Dubai | 2500 | 2.5 hours | Dining |
| Burj Khalifa (124th Floor) | Dubai | 1800 | 1.5 hours | Sightseeing |
| Dubai Frame | Dubai | 800 | 1 hour | Sightseeing |
| Aquaventure Waterpark | Dubai | 3200 | Full Day | Theme Park |
| Abu Dhabi City Tour | Abu Dhabi | 4500 | 10 hours | Day Trip |
| Museum of the Future | Dubai | 1500 | 2 hours | Sightseeing |

#### Tab: `Flights`
| Airline | From | To | Class | Price Per Person | Duration |
|---|---|---|---|---|---|
| Air India | Delhi | Dubai | Economy | 15000 | 3h 30m |
| Emirates | Mumbai | Dubai | Economy | 18000 | 3h 15m |
| IndiGo | Delhi | Dubai | Economy | 12000 | 3h 40m |
| Emirates | Delhi | Dubai | Business | 45000 | 3h 30m |

#### Tab: `Visa`
| Visa Type | Country | Price Per Person | Processing Time |
|---|---|---|---|
| Tourist Visa (30 days) | UAE | 6500 | 3-4 working days |
| Tourist Visa (60 days) | UAE | 9500 | 3-4 working days |
| Transit Visa (96 hours) | UAE | 3500 | 2 working days |

#### Tab: `Transfers`
| Transfer Type | Vehicle | City | Capacity | Price |
|---|---|---|---|---|
| Airport Pickup (Private) | Sedan | Dubai | 3 | 2500 |
| Airport Pickup (Private) | SUV | Dubai | 6 | 3500 |
| Airport Roundtrip (Private) | Sedan | Dubai | 3 | 4500 |
| Airport Roundtrip (Private) | SUV | Dubai | 6 | 6500 |

#### Tab: `Config`
| Key | Value |
|---|---|
| Company Name | Traverse Globe |
| Phone | +91 XXXXXXXXXX |
| Email | info@traverseglobe.com |
| Website | www.traverseglobe.com |
| Terms | Prices are subject to availability and may change without prior notice. Booking is confirmed only after receipt of advance payment. Cancellation charges apply as per company policy. |

> **Column names in Row 1 must match exactly** (case-sensitive). Data starts
> from Row 2. Add as many rows as you need — the tool reads all of them.

### Step 2 — Copy the Sheet ID

Open the Sheet. The URL looks like:
```
https://docs.google.com/spreadsheets/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/edit
                                       ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                                        This part is the Sheet ID
```
Copy that ID.

### Step 3 — Create the Apps Script Project

1. Go to [script.google.com](https://script.google.com) → **New project**
2. Rename the project to **"Itinerary Generator"**
3. Delete the default `Code.gs` contents
4. Paste the entire contents of `Code.gs` from this folder
5. **Replace** `YOUR_SPREADSHEET_ID_HERE` on line 10 with your actual Sheet ID
6. Click **+** next to Files → **HTML** → name it `Index` (not Index.html, just `Index`)
7. Paste the entire contents of `Index.html` from this folder
8. Click **Save** (Ctrl+S)

### Step 4 — Deploy as Web App

1. Click **Deploy** → **New deployment**
2. Click the gear icon → **Web app**
3. Set:
   - **Description**: Itinerary Generator
   - **Execute as**: Me
   - **Who has access**: Anyone with Google account *(or just your team's domain)*
4. Click **Deploy**
5. **Authorize** when prompted (review permissions — it needs Sheets, Gmail, Drive)
6. Copy the **Web app URL** — this is what your agents will bookmark

### Step 5 — Use It

1. Open the Web app URL on any device (desktop or tablet)
2. Fill in customer details
3. Select hotel, activities, flights, visa, transfers
4. Watch the price summary update in real-time
5. Click:
   - **Download PDF** → saves a branded PDF to your computer
   - **Send Email** → sends the PDF as a Gmail attachment directly
   - **WhatsApp** → downloads the PDF + opens WhatsApp with a summary message pre-filled; attach the PDF in the chat

---

## Updating Prices

Just edit the Google Sheet. The web app reads live data from the Sheet every
time it loads — no redeployment needed. Add new hotels, change prices, add
new activities — it all appears in the tool instantly.

## Adding New Destinations

Add rows with the new city name in the **City** column across all relevant
tabs. The destination dropdown auto-populates from the data.

## Customization

- **Company branding in PDF**: Edit the `buildPdf()` function in `Index.html`
  to change colors, layout, add logo (convert logo to base64 and use
  `doc.addImage()`)
- **Email template**: Edit the `htmlBody` string in the `sendViaEmail()`
  function
- **WhatsApp message**: Edit the `msg` string in the `sendViaWhatsApp()`
  function
- **Terms**: Update the `Terms` row in the Config tab

## Limits (Free Tier)

| Service | Daily Limit | Enough? |
|---|---|---|
| Gmail sending | 100 emails/day (personal) or 1,500/day (Workspace) | Yes |
| Apps Script execution | 90 min/day | Yes |
| Sheet reads | 50,000 reads/day | Yes |
| Drive storage | 15 GB | Yes |

For a small-to-medium travel team, you will never hit these limits.

## Security Notes

- The Sheet data stays private — only the deployed web app can read it
- Emails are sent from **your** Gmail account (the one that deployed the script)
- No data leaves Google's infrastructure (except the WhatsApp deep link)
- The PDF is generated in the browser and never uploaded anywhere (unless you
  click "Send Email", which sends it through Gmail)
