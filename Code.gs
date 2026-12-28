/**
 * Online-Buchungssystem, Google Apps Script
 * Werte in CONFIG anpassen, dann setup einmal ausführen, dann Deploy > New deployment > Web app.
 * Die Kontaktdaten unten sind Beispielwerte.
 */
// Hier den Web-App-Link (endet mit /exec) eintragen, damit der Admin-Link in der E-Mail stimmt.
const SITE_URL = '';
function siteUrl_() { return SITE_URL || ScriptApp.getService().getUrl(); }

const CONFIG = {
  name: 'مركز الشفاء',                    // Name des Zentrums
  tagline: 'للرقية الشرعية والإرشاد الروحي',
  name_fr: 'Centre Achifaa',
  tagline_fr: 'Roqya charia et accompagnement spirituel',
  name_en: 'Achifaa Center',
  tagline_en: 'Ruqyah and spiritual guidance',
  raqi: 'الاسم',                          // Beispielwert
  raqi_latin: 'Name',                     // Beispielwert
  city: 'بركان',
  address: 'العنوان',                     // Beispielwert
  phone: '0600000000',                    // Beispielwert
  whatsapp: '212600000000',               // Beispielwert, internationales Format ohne +
  instagram: '',
  mapsLink: '',                           // Google-Maps-Link
  ruqyaPrice: '',                         // leer lassen, um den Preis zu verstecken
  season: 'winter',                       // 'winter' = bis 21:00, 'summer' = bis 23:00
  closedDay: 5,                           // 5 = Freitag (0 = Sonntag)
  daysAhead: 60                           // maximal so viele Tage im Voraus buchen
};

const TZ = 'Africa/Casablanca';
const SHEET = 'الحجوزات';
const HEAD = ['الرمز','تاريخ الطلب','الاسم','الهاتف','المدينة','الجلسة لـ','اليوم','الفترة','ملاحظة','الحالة','رد المركز','تاريخ القرار','الخدمة'];
const SERVICES = ['الرقية الشرعية'];
const PERIODS = {morning:'الصباح', afternoon:'بعد الظهر', evening:'الليل (بعد المغرب)'};
const PERIOD_END = {morning:'13', afternoon:'18', evening: CONFIG.season === 'summer' ? '23' : '21'};   // Endstunde jeder Tageszeit
const STATUS = {pending:'في الانتظار', accepted:'مقبول', refused:'مرفوض'};
const WHO = ['رجل','امرأة','طفل مع وليه'];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) sh.appendRow(HEAD);
  sh.setFrozenRows(1);
  sh.getRange('A:M').setNumberFormat('@');
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('ADMIN_KEY')) p.setProperty('ADMIN_KEY', Utilities.getUuid().replace(/-/g, ''));
  Logger.log('Fertig. Admin-Link nach der Bereitstellung: Web-App-Link + ?admin=' + p.getProperty('ADMIN_KEY'));
}

function doGet(e) {
  const key = (e && e.parameter && e.parameter.admin) || '';
  if (key) {
    if (!isAdmin_(key)) return HtmlService.createHtmlOutput('<p dir="rtl" style="font-family:sans-serif;padding:24px">الرابط غير صحيح.</p>');
    const t = HtmlService.createTemplateFromFile('Admin');
    t.cfgJson = cfgJson_(); t.key = key;
    return t.evaluate().setTitle('لوحة المواعيد · ' + CONFIG.name).addMetaTag('viewport', 'width=device-width, initial-scale=1');
  }
  const t = HtmlService.createTemplateFromFile('Index');
  t.cfgJson = cfgJson_();
  return t.evaluate().setTitle(CONFIG.name + ' · ' + CONFIG.tagline).addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function cfgJson_() {
  return JSON.stringify(Object.assign({}, CONFIG, {today: today_()})).replace(/</g, '\\u003c');
}
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function isAdmin_(key) {
  const k = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  return !!k && String(key) === k;
}
function sheet_() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET); }
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;   // verhindert Formeln in der Tabelle
  return s;
}
function digits_(s) { return String(s || '').replace(/\D/g, ''); }

function submitBooking(f) {
  f = f || {};
  if (f.website) return {ok: true, id: '—'};          // verstecktes Feld gegen Spam-Bots
  const name = clean_(f.name, 80), phone = clean_(f.phone, 25), city = clean_(f.city, 60), note = clean_(f.note, 500);
  const who = WHO.indexOf(f.who) >= 0 ? f.who : WHO[0];
  const service = SERVICES.indexOf(f.service) >= 0 ? f.service : SERVICES[0];
  const period = PERIODS[f.period] ? f.period : '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(f.date || '') ? f.date : '';
  if (!name || digits_(phone).length < 9 || !date || !period) throw new Error('ERR_FIELDS');
  const t = today_();
  const d = new Date(date + 'T12:00:00Z');
  const max = new Date(t + 'T12:00:00Z'); max.setUTCDate(max.getUTCDate() + CONFIG.daysAhead);
  if (date < t || d > max) throw new Error('ERR_RANGE');
  if (d.getUTCDay() === CONFIG.closedDay) throw new Error('ERR_FRIDAY');
  if (date === t && Utilities.formatDate(new Date(), TZ, 'HH') >= PERIOD_END[period]) throw new Error('ERR_PERIOD');

  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let id;
  try {
    const sh = sheet_();
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]) : [];
    do { id = 'T' + Math.floor(10000 + Math.random() * 90000); } while (ids.indexOf(id) >= 0);
    sh.appendRow([id, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), name, "'" + phone.replace(/^'/, ''), city, who, date, PERIODS[period], note, STATUS.pending, '', '', service]);
  } finally { lock.releaseLock(); }

  try {
    const owner = Session.getEffectiveUser().getEmail();
    const link = siteUrl_() + '?admin=' + PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
    MailApp.sendEmail(owner, 'طلب موعد جديد ' + id + ' · ' + date,
      'الاسم: ' + name + '\nالهاتف: ' + phone + '\nالمدينة: ' + city + '\nالخدمة: ' + service + '\nالجلسة لـ: ' + who +
      '\nاليوم: ' + date + ' · ' + PERIODS[period] + (note ? '\nملاحظة: ' + note : '') +
      '\n\nاقبل الطلب أو ارفضه من لوحة المواعيد:\n' + link);
  } catch (err) {}
  return {ok: true, id: id};
}

function checkStatus(id, phone) {
  const sh = sheet_(); if (sh.getLastRow() < 2) return null;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getDisplayValues();
  const p = digits_(phone).slice(-6);
  const r = rows.find(x => x[0] === String(id || '').trim().toUpperCase() && p.length >= 6 && digits_(x[3]).slice(-6) === p);
  return r ? {id: r[0], date: r[6], period: r[7], status: r[9], reply: r[10]} : null;
}

function adminList(key) {
  if (!isAdmin_(key)) throw new Error('غير مسموح');
  const sh = sheet_(); if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getDisplayValues().map((r, i) => ({
    row: i + 2, id: r[0], created: r[1], name: r[2], phone: r[3], city: r[4], who: r[5], date: r[6], period: r[7], note: r[8], status: r[9], reply: r[10], service: r[12] || SERVICES[0]
  }));
}

function adminDecide(key, id, status, reply) {
  if (!isAdmin_(key)) throw new Error('غير مسموح');
  if (!STATUS[status]) throw new Error('حالة غير معروفة');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = sheet_();
    const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]);
    const i = ids.indexOf(id); if (i < 0) throw new Error('الطلب غير موجود');
    sh.getRange(i + 2, 10, 1, 3).setValues([[STATUS[status], clean_(reply, 300), status === 'pending' ? '' : Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')]]);
  } finally { lock.releaseLock(); }
  return true;
}

/** Nach der Bereitstellung ausführen: zeigt den Admin-Link im Ausführungsprotokoll. */
function adminLink() {
  Logger.log(siteUrl_() + '?admin=' + PropertiesService.getScriptProperties().getProperty('ADMIN_KEY'));
}
