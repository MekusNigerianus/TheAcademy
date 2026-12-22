// Academy optional parent summaries. Configure SPREADSHEET_ID and
// SUMMARY_TOKEN in Apps Script Project Settings > Script Properties.
// No child names, schedule details, task names, weather location, or PINs.
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var props = PropertiesService.getScriptProperties();
    var expected = props.getProperty('SUMMARY_TOKEN');
    var spreadsheetId = props.getProperty('SPREADSHEET_ID');
    if (!expected || expected.length < 20 || !spreadsheetId) return result_('not-configured');
    if (!e || !e.postData || !e.postData.contents || e.postData.contents.length > 5000) return result_('invalid');
    var data = JSON.parse(e.postData.contents);
    if (data.token !== expected) return result_('unauthorized');
    if (data.academySummary !== 1 || !dateKey_(data.sentOn) || !Array.isArray(data.weeks) || data.weeks.length !== 2 || !data.weeks.every(validWeek_)) return result_('invalid');
    if (data.weeks[0].week === data.weeks[1].week) return result_('invalid');
    lock.waitLock(10000);
    var book = SpreadsheetApp.openById(spreadsheetId);
    var sheet = book.getSheetByName('Weekly') || book.insertSheet('Weekly');
    if (sheet.getLastRow() === 0) sheet.appendRow(['Week','Winning days','Days recorded','Drills completed','Drills applicable','Rest days','Match won','Updated']);
    data.weeks.forEach(function(w) {
      var row = 0;
      if (sheet.getLastRow() > 1) {
        var keys = sheet.getRange(2,1,sheet.getLastRow()-1,1).getDisplayValues();
        for (var i=0;i<keys.length;i++) if (keys[i][0].replace(/^'/,'') === w.week) { row=i+2;break; }
      }
      var values = ["'"+w.week,w.wins,w.daysRecorded,w.drillsCompleted,w.drillsApplicable,w.restDays,w.matchWon===null?'In progress':w.matchWon?"Yes":"No","'"+data.sentOn];
      if(row) sheet.getRange(row,1,1,values.length).setValues([values]); else sheet.appendRow(values);
    });
    return result_('ok');
  } catch(err) {
    // Do not log the request body or token.
    return result_('error');
  } finally {
    if(lock.hasLock())lock.releaseLock();
  }
}
function dateKey_(v) {
  if(typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  var d=new Date(v+'T12:00:00Z');
  return !isNaN(d.getTime()) && d.toISOString().slice(0,10)===v;
}
function bounded_(v,max) { return Number.isInteger(v) && v>=0 && v<=max; }
function validWeek_(w) {
  return w && dateKey_(w.week) && new Date(w.week+'T12:00:00Z').getUTCDay()===1 &&
    bounded_(w.wins,7) && bounded_(w.daysRecorded,7) && w.wins<=w.daysRecorded &&
    bounded_(w.drillsCompleted,707) && bounded_(w.drillsApplicable,707) && w.drillsCompleted<=w.drillsApplicable &&
    bounded_(w.restDays,2) && (w.matchWon===null||typeof w.matchWon==='boolean');
}
function result_(status) {
  return ContentService.createTextOutput(JSON.stringify({status:status})).setMimeType(ContentService.MimeType.JSON);
}
