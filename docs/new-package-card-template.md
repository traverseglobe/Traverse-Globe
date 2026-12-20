# New Travel Package Card — Launch Template

Use this to add a new package **card** to the website. A card is one **"Travel Package"**
document in **Sanity Studio** — no code change or deploy needed. Fill in the template below,
create the document, set **Active = ON**, and it appears on the site within ~5 minutes.

> Studio: run `npx sanity dev` in `sanity-studio/`, or use the hosted Studio. New doc → **Travel Package**.

---

## 1. Copy-paste fill-in template

Required fields are marked `(required)`. Delete the hint text and fill your values.

```
Package ID:            (required)  e.g. 101   — any unique number
Slug:                  (auto)      generated from the title; leave Studio to fill it
Category:              (required)  one of: uae | bali | thailand | singapore | srilanka |
                                   vietnam | laos | andaman | jaipur | kerala | kashmir | chardhamyatra
Package Title:         (required)  e.g. Dubai Ultimate Experience – 5-Star Stay | Visa Included
Price (INR):           (required)  e.g. 54999
Strike Price (INR):                e.g. 74999   — optional; shows crossed-out price + % off
Destination:           (required)  e.g. Dubai, UAE
Duration:              (required)  e.g. 4N/5D
Rating:                            e.g. 4.7   — optional (0–5), defaults to 4.5
Reviews:                           e.g. 128   — optional, defaults to 0
Overview:              (required)  50–1000 characters (shown on the detail page)
Highlights:            (required)  min 3 bullet points
   -
   -
   -
Inclusions:            (required)  min 3
   -
   -
   -
Exclusions:            (required)  min 3
   -
   -
   -
Banner Image URL:      (required)  the CARD's main photo (see image rules below)
Gallery Images:        (required)  3–10 image URLs
   -
   -
   -
Themes:                            honeymoon | family | adventure | pilgrimage | beach | hills  (pick any)
Urgency Badge:                     high-demand | few-seats | just-launched | sold-out  (optional)
Savings %:                         optional override; else auto-calculated from Strike Price
Free cancellation days:            e.g. 7   — optional; shows a "Free cancellation up to X days" chip
Featured:                          ON/OFF — ON surfaces it on the homepage (default OFF)
Active:                            ON/OFF — must be ON to show on the site (default ON)

Itinerary (detail page, optional) — one block per day:
   Day 1 — Title:                  e.g. Arrival & Marina Dinner Cruise
          Description:             what happens that day
   Day 2 — Title:
          Description:
   ...

Hotels (detail page, optional):
   Title:                          e.g. 5-Star Stay Options
   Options:                        list of hotel names
      -
      -
   Note:                           e.g. Similar category hotels may be provided
```

---

## 2. Field reference

### Required (card will not save without these)
| Field | Type | Rule / example |
|---|---|---|
| Package ID | number | Unique, positive integer |
| Slug | slug | Auto-generated from title (the page URL) |
| Category | dropdown | Decides **which page** the card appears on |
| Package Title | text | ≤ 150 chars |
| Price (INR) | number | ≥ 0 |
| Destination | text | e.g. "Dubai, UAE" |
| Duration | text | e.g. "4N/5D" |
| Overview | long text | 50–1000 chars |
| Highlights | list | ≥ 3 |
| Inclusions | list | ≥ 3 |
| Exclusions | list | ≥ 3 |
| Banner Image URL | url | The card's main photo |
| Gallery Images | list of urls | 3–10 |

### Optional (badges / extras that make the card richer)
| Field | Effect on the card/page |
|---|---|
| Strike Price | Crossed-out original price + automatic "% off" |
| Rating / Reviews | The ⭐ rating and review count (defaults 4.5 / 0) |
| Themes | Lists the card under theme browse pages (Honeymoon, Family, …) |
| Urgency Badge | 🔥 High demand · ⚡ Few left · 🎉 Just launched · Sold out |
| Savings % | Manual override of the discount % |
| Free cancellation days | "Free cancellation up to X days" chip on the detail page |
| Featured | Surfaces the card on the homepage |
| Active | Visibility/bookable toggle (keep ON to show) |
| Published At | Auto-set; controls ordering (newest first) |

### Detail-page-only (nested blocks)
- **Itinerary → Days**: each day = *Day Title* + *Description*
- **Hotels**: *Title* + *Options* (hotel names) + *Note*

---

## 3. Where the card shows up
- **Category = `uae`** → the homepage **"Handpicked Escapes"** carousel + Dubai pages
- **Any other category** → that destination's own page (e.g. `bali` → Bali page)
- **Featured = ON** → additional homepage placement

---

## 4. 3 rules you must follow
1. **No dots in the document ID** — use dashes (e.g. `package-dubai-5star-visa`). A dot makes the
   card invisible to the public site even though it looks fine in Studio.
2. **Use optimized, sized image URLs** (WebP/Pexels/Unsplash) for Banner & Gallery — not 2–3 MB
   camera-original links, which slow the page.
3. **Prices are in INR** — the card renders `₹` automatically; enter the number only.

---

## 5. Minimum to go live
ID · Slug · Category · Title · Price · Destination · Duration · Overview · 3 Highlights ·
3 Inclusions · 3 Exclusions · Banner Image · 3 Gallery Images → set **Active = ON**. Done.
