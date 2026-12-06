/**
 * Traverse Globe — Itinerary Generator (Google Apps Script backend)
 *
 * Server-side functions that read pricing from the linked Google Sheet,
 * send emails via Gmail, and serve the web-app UI.
 *
 * SETUP: Replace SPREADSHEET_ID with your actual Sheet ID.
 */

const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';

/* ------------------------------------------------------------------ */
/*  Web-app entry point                                                */
/* ------------------------------------------------------------------ */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Traverse Globe — Itinerary Generator')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ------------------------------------------------------------------ */
/*  Sheet helpers                                                      */
/* ------------------------------------------------------------------ */

function _getSheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function _sheetToObjects(sheetName) {
  var sheet = _getSheet().getSheetByName(sheetName);
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  var headers = data[0].map(function (h) { return String(h).trim(); });
  return data.slice(1)
    .filter(function (row) { return row.some(function (c) { return c !== ''; }); })
    .map(function (row) {
      var obj = {};
      headers.forEach(function (h, i) { obj[h] = row[i]; });
      return obj;
    });
}

/* ------------------------------------------------------------------ */
/*  Public data-fetching functions (called from client via             */
/*  google.script.run)                                                 */
/* ------------------------------------------------------------------ */

function getAllData() {
  return {
    hotels:     _sheetToObjects('Hotels'),
    activities: _sheetToObjects('Activities'),
    flights:    _sheetToObjects('Flights'),
    visa:       _sheetToObjects('Visa'),
    transfers:  _sheetToObjects('Transfers'),
    config:     _configAsMap()
  };
}

function _configAsMap() {
  var rows = _sheetToObjects('Config');
  var map = {};
  rows.forEach(function (r) {
    if (r['Key']) map[String(r['Key']).trim()] = r['Value'];
  });
  return map;
}

/* ------------------------------------------------------------------ */
/*  Email delivery                                                     */
/* ------------------------------------------------------------------ */

/**
 * @param {Object} payload
 *   - to          : recipient email
 *   - subject     : email subject line
 *   - htmlBody    : email body HTML
 *   - pdfBase64   : base-64 encoded PDF bytes
 *   - fileName    : attachment file name
 */
function sendItineraryEmail(payload) {
  try {
    var pdfBytes = Utilities.base64Decode(payload.pdfBase64);
    var blob = Utilities.newBlob(pdfBytes, 'application/pdf', payload.fileName);

    GmailApp.sendEmail(payload.to, payload.subject, '', {
      htmlBody: payload.htmlBody,
      attachments: [blob],
      name: 'Traverse Globe'
    });

    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/* ------------------------------------------------------------------ */
/*  WhatsApp helper                                                    */
/* ------------------------------------------------------------------ */

/**
 * Returns a wa.me deep-link.  The agent opens it in a new tab, which
 * launches WhatsApp Web / Desktop with the message pre-filled.
 *
 * @param {string} phone   — raw phone input from the form
 * @param {string} message — pre-filled text
 * @return {string} full URL
 */
function buildWhatsAppLink(phone, message) {
  var cleaned = String(phone).replace(/[^0-9]/g, '');
  if (cleaned.length === 10) cleaned = '91' + cleaned;
  return 'https://wa.me/' + cleaned + '?text=' + encodeURIComponent(message);
}

/* ------------------------------------------------------------------ */
/*  Save PDF to Google Drive (optional — gives a shareable link)       */
/* ------------------------------------------------------------------ */

function savePdfToDrive(payload) {
  try {
    var pdfBytes = Utilities.base64Decode(payload.pdfBase64);
    var blob = Utilities.newBlob(pdfBytes, 'application/pdf', payload.fileName);
    var file = DriveApp.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { success: true, url: file.getUrl(), id: file.getId() };
  } catch (e) {
    return { success: false, error: e.message };
  }
}
