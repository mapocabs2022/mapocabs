/**
 * mapocabs CRM add-on. Create this as a NEW file in your Apps Script project (+ → Script → name it Crm).
 *
 * Then add ONE line at the very top inside each of your existing functions (in your main code file):
 *
 *   function doGet(e) {
 *     var c = mcrmGet_(e); if (c) return c;      // <-- add
 *     ...your existing code...
 *   }
 *   function doPost(e) {
 *     var c = mcrmPost_(e); if (c) return c;     // <-- add
 *     ...your existing code...
 *   }
 *
 * Then Deploy → Manage deployments → pencil → New version → Deploy.
 * It creates three new tabs in your sheet (McrmCustomers, McrmLog, McrmConfig) and never edits your other tabs.
 */
function mcrmGet_(e) {
  var p = (e && e.parameter) || {};
  if (p.action !== 'mcrmPing') return null;
  return mcrmOut_({ status: 'ok', mcrm: 1 }, p.callback);
}

function mcrmPost_(e) {
  var b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return null; }
  if (!b || String(b.action || '').indexOf('mcrm') !== 0) return null;   // not ours: your code handles it
  if (!mcrmAuth_(b.key)) return mcrmOut_({ status: 'unauthorized' });

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    if (b.action === 'mcrmLoad') {
      var cfg = mcrmMap_('McrmConfig');
      var log = mcrmMap_('McrmLog');
      return mcrmOut_({ status: 'ok', profiles: mcrmMap_('McrmCustomers'),
        log: Object.keys(log).map(function (k) { return log[k]; }),
        settings: cfg.settings || null, templates: cfg.templates || null });
    }
    if (b.action === 'mcrmSaveProfile') {
      mcrmPatch_(b.mobile, b.patch);
    } else if (b.action === 'mcrmLog') {
      var en = b.entry || {};
      if (!/^\d{10}$/.test(en.mobile) || !/^l[a-z0-9]+$/.test(en.id)) throw new Error('Bad entry');
      mcrmPut_('McrmLog', en.id, en);
      if (b.patch) mcrmPatch_(en.mobile, b.patch);
    } else if (b.action === 'mcrmSaveConfig') {
      if (b.settings) mcrmPut_('McrmConfig', 'settings', b.settings);
      if (b.templates) mcrmPut_('McrmConfig', 'templates', b.templates);
    } else {
      return mcrmOut_({ status: 'error', message: 'Unknown CRM action' });
    }
    return mcrmOut_({ status: 'ok' });
  } catch (err) {
    return mcrmOut_({ status: 'error', message: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

// Uses your dashboard's own PIN check: the PIN is valid only if your "list" action accepts it.
function mcrmAuth_(key) {
  if (!key) return false;
  try {
    var res = doPost({ parameter: {}, postData: { contents: JSON.stringify({ action: 'list', key: key }) } });
    return JSON.parse(res.getContent()).status === 'ok';
  } catch (x) { return false; }
}

function mcrmSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('No spreadsheet is linked to this script');
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange('A:B').setNumberFormat('@');
    sh.appendRow(['Key', 'Data']);
  }
  return sh;
}
function mcrmMap_(name) {
  var rows = mcrmSheet_(name).getDataRange().getValues(), out = {};
  for (var i = 1; i < rows.length; i++) {
    try { out[String(rows[i][0])] = JSON.parse(rows[i][1]); } catch (x) {}
  }
  return out;
}
function mcrmPut_(name, key, obj) {
  var sh = mcrmSheet_(name), json = JSON.stringify(obj);
  if (json.length > 45000) throw new Error('Too much text to save');
  var rows = sh.getDataRange().getValues(), row = rows.length + 1;
  for (var i = 1; i < rows.length; i++) if (String(rows[i][0]) === String(key)) { row = i + 1; break; }
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  sh.getRange(row, 1, 1, 2).setNumberFormat('@').setValues([[String(key), json]]);
}
function mcrmPatch_(mobile, patch) {
  if (!/^\d{10}$/.test(mobile)) throw new Error('Bad mobile number');
  var cur = mcrmMap_('McrmCustomers')[mobile] || {};
  Object.keys(patch || {}).forEach(function (k) { cur[k] = patch[k]; });
  mcrmPut_('McrmCustomers', mobile, cur);
}
function mcrmOut_(obj, callback) {
  var json = JSON.stringify(obj);
  if (callback && /^[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
