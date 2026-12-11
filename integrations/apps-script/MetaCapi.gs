/**
 * Meta Conversions API — server-side "Lead" for Traverse Globe.
 *
 * Lives in the Google Apps Script bound to the leads sheet (the Web App every site
 * form posts to; see src/lib/submitLead.js). Add this file to that script project
 * as-is, set the Script Properties below, and call sendMetaCapiLead(data) from doPost
 * AFTER the sheet row is written (see README.md in this folder).
 *
 * Why server-side: the browser pixel loses a large share of leads to ad blockers,
 * Safari ITP and in-app browsers. CAPI reports the same lead from Google's servers.
 * Both carry the same event_id, so Meta counts it once.
 *
 * Privacy: the site only attaches `data.meta` when the visitor granted ADVERTISING
 * consent on a real deployment. No `meta` → this function does nothing. Contact
 * details are normalised and SHA-256 hashed here, so the raw values never reach Meta.
 *
 * Script Properties (Project Settings → Script Properties):
 *   META_PIXEL_ID         814339692478366            (required)
 *   META_CAPI_TOKEN       access token from Events Manager (required, keep secret)
 *   META_TEST_EVENT_CODE  e.g. TEST12345 — routes events to "Test events" only.
 *                         Set while verifying, DELETE it to go live.
 *   META_GRAPH_VERSION    optional, default below. Bump when Meta retires it.
 */

var META_DEFAULT_GRAPH_VERSION = 'v26.0';

/** Lead keys (from the site) that carry campaign attribution, in a stable order. */
var TG_ATTRIBUTION_KEYS = [
  'utmSource', 'utmMedium', 'utmCampaign', 'utmContent', 'utmTerm',
  'gclid', 'fbclid', 'referrer', 'landingPage'
];

/**
 * Values for TG_ATTRIBUTION_KEYS, in order, for appending to a sheet row.
 * Only needed if your doPost writes a fixed column list (add the same headers).
 */
function attributionValues(lead) {
  return TG_ATTRIBUTION_KEYS.map(function (k) { return (lead && lead[k]) || ''; });
}

/**
 * Send one lead to the Conversions API.
 * @param {Object} lead  the parsed JSON body the site posted.
 * @return {Object} { sent, status, response } or { skipped: reason } — never throws
 *   for configuration/consent cases; network errors are caught and logged.
 */
function sendMetaCapiLead(lead) {
  var m = lead && lead.meta;
  if (!m || !m.eventId) return { skipped: 'no-ad-consent-or-context' };

  var props = PropertiesService.getScriptProperties();
  var pixelId = props.getProperty('META_PIXEL_ID');
  var token = props.getProperty('META_CAPI_TOKEN');
  if (!pixelId || !token) return { skipped: 'not-configured' };
  var version = props.getProperty('META_GRAPH_VERSION') || META_DEFAULT_GRAPH_VERSION;
  var testCode = props.getProperty('META_TEST_EVENT_CODE');

  var userData = {};
  if (m.clientUserAgent) userData.client_user_agent = String(m.clientUserAgent);
  if (m.fbp) userData.fbp = String(m.fbp);
  if (m.fbc) userData.fbc = String(m.fbc);

  var email = normaliseEmail_(lead.email);
  if (email) userData.em = [sha256_(email)];
  var phone = normalisePhone_(lead.phone);
  if (phone) userData.ph = [sha256_(phone)];
  var names = normaliseName_(lead.name);
  if (names.fn) userData.fn = [sha256_(names.fn)];
  if (names.ln) userData.ln = [sha256_(names.ln)];

  var event = {
    event_name: m.eventName || 'Lead',
    event_time: eventTime_(m.eventTime),
    event_id: String(m.eventId),
    action_source: 'website',
    event_source_url: m.eventSourceUrl || lead.pageUrl || '',
    user_data: userData,
    custom_data: { content_name: lead.formName || '' }
  };
  if (lead['package']) event.custom_data.content_category = String(lead['package']).slice(0, 200);

  var body = { data: [event], access_token: token };
  if (testCode) body.test_event_code = testCode;

  try {
    var res = UrlFetchApp.fetch(
      'https://graph.facebook.com/' + version + '/' + pixelId + '/events',
      {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(body),
        muteHttpExceptions: true
      }
    );
    var status = res.getResponseCode();
    var text = res.getContentText();
    if (status !== 200) console.error('Meta CAPI ' + status + ': ' + text);
    return { sent: status === 200, status: status, response: text };
  } catch (err) {
    console.error('Meta CAPI request failed: ' + err);
    return { sent: false, error: String(err) };
  }
}

/**
 * Manual check from the Apps Script editor (Run → testMetaCapi). Refuses to run
 * without META_TEST_EVENT_CODE so it can never put a fake lead into live data.
 * Then open Events Manager → your pixel → Test events and look for "Lead".
 */
function testMetaCapi() {
  var code = PropertiesService.getScriptProperties().getProperty('META_TEST_EVENT_CODE');
  if (!code) throw new Error('Set META_TEST_EVENT_CODE first (Events Manager → Test events).');
  var result = sendMetaCapiLead({
    formName: 'capi-test',
    name: 'Test Lead',
    email: 'capi-test@example.com',
    phone: '9876543210',
    pageUrl: 'https://traverseglobe.com/',
    meta: {
      eventId: 'capi_test_' + Date.now(),
      eventName: 'Lead',
      eventTime: Math.floor(Date.now() / 1000),
      eventSourceUrl: 'https://traverseglobe.com/',
      clientUserAgent: 'Mozilla/5.0 (Apps Script CAPI test)'
    }
  });
  console.log(JSON.stringify(result));
  return result;
}

// ---------------------------------------------------------------- helpers

function sha256_(value) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8
  );
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function normaliseEmail_(raw) {
  var e = String(raw || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : '';
}

/**
 * Meta wants digits only, WITH country code. Three site forms already send "+91…";
 * the contact, hero and brochure forms send whatever was typed, so infer the code
 * for the two markets we serve:
 *   10 digits starting 6–9          → Indian mobile   → 91 + number
 *   0 + 10 digits (Indian trunk 0)  → 91 + number
 *   05 + 8 digits (UAE trunk 0)     → 971 + number without the 0
 *   5 + 8 digits                    → UAE mobile      → 971 + number
 * Anything else is assumed to already include its country code.
 */
function normalisePhone_(raw) {
  var d = String(raw || '').replace(/\D/g, '');
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (/^05\d{8}$/.test(d)) d = '971' + d.slice(1);
  else if (/^5\d{8}$/.test(d)) d = '971' + d;
  else if (/^0[6-9]\d{9}$/.test(d)) d = '91' + d.slice(1);
  else if (/^[6-9]\d{9}$/.test(d)) d = '91' + d;
  return d.length >= 8 && d.length <= 15 ? d : '';
}

function normaliseName_(raw) {
  var parts = String(raw || '')
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, '')
    .trim()
    .split(/\s+/)
    .filter(String);
  return {
    fn: parts[0] || '',
    ln: parts.length > 1 ? parts[parts.length - 1] : ''
  };
}

/** Meta rejects events older than 7 days or in the future; fall back to now. */
function eventTime_(t) {
  var now = Math.floor(Date.now() / 1000);
  var n = Number(t);
  if (!n || n > now + 60 || n < now - 7 * 24 * 3600) return now;
  return Math.floor(n);
}
