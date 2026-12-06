// VYLO Christmas order receiver. Paste into the spreadsheet's Apps Script project.
const VYLO_SHEET_ID = '1GQWgjReUqp_sKPYRbu-uUIK18v9-OSan_c1a0xdTL3I';
const VYLO_TAB = 'الطلبات';
const VYLO_ORIGIN = 'https://promoveraagency-ecom.github.io';
const VYLO_GOVS = ['القاهرة','الجيزة','الإسكندرية','القليوبية','المنوفية','الشرقية','الغربية','الدقهلية','البحيرة','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','مطروح','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','شمال سيناء','جنوب سيناء'];
function cleanVylo_(value,min,max) {
  if(typeof value!=='string') throw new Error('بيانات غير صحيحة');
  const text=value.trim().replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ');
  if(text.length<min||text.length>max) throw new Error('راجع بيانات الطلب');
  return text;
}
function textVylo_(text) { return /^[=+\-@]/.test(text) ? "'"+text : text; }
function phoneVylo_(value) {
  let n=String(value||'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[\s()+-]/g,'');
  if(n.startsWith('0020'))n=n.slice(4);else if(n.startsWith('20'))n=n.slice(2);
  if(/^1[0125]\d{8}$/.test(n))n='0'+n;
  if(!/^01[0125]\d{8}$/.test(n))throw new Error('رقم الموبايل غير صحيح');
  return n;
}
function saveVyloOrder_(input) {
  if(!input||typeof input!=='object'||input.website)throw new Error('طلب غير صحيح');
  const requestId=String(input.requestId||'');
  if(!/^[a-zA-Z0-9-]{20,100}$/.test(requestId))throw new Error('معرّف الطلب غير صحيح');
  const o=input.order||{};
  const name=cleanVylo_(o.customer,2,80),phone=phoneVylo_(o.phone),child=cleanVylo_(o.child,2,50);
  const gov=cleanVylo_(o.governorate,2,50),city=cleanVylo_(o.city,2,80),address=cleanVylo_(o.address,10,300),notes=cleanVylo_(o.notes||'',0,400);
  if(!VYLO_GOVS.includes(gov))throw new Error('المحافظة غير صحيحة');
  const lock=LockService.getScriptLock();lock.waitLock(25000);
  try {
    const sheet=SpreadsheetApp.openById(VYLO_SHEET_ID).getSheetByName(VYLO_TAB);
    if(!sheet||sheet.getRange(1,18).getValue()!=='معرّف التسجيل')throw new Error('إعداد الشيت غير مكتمل');
    const last=sheet.getLastRow();
    if(last>1) {
      const existing=sheet.getRange(2,18,last-1,1).createTextFinder(requestId).matchEntireCell(true).findNext();
      if(existing) {
        const row=sheet.getRange(existing.getRow(),1,1,18).getValues()[0];
        if(String(row[3])!==phone||String(row[2])!==name||String(row[4])!==child||String(row[5])!==gov||String(row[6])!==city||String(row[7])!==address||String(row[8])!==notes)throw new Error('بيانات الطلب تغيرت، أعد المحاولة');
        return {ok:true,orderId:row[0],total:570,deposit:100,remainingAfterDeposit:470};
      }
    }
    const id='VY27-'+Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase();
    const next=last+1;
    if(next>sheet.getMaxRows())sheet.insertRowsAfter(sheet.getMaxRows(),1000);
    sheet.getRange(next,4).setNumberFormat('@');
    const row=[id,new Date(),textVylo_(name),phone,textVylo_(child),gov,textVylo_(city),textVylo_(address),textVylo_(notes),490,80,570,100,0,'=L'+next+'-N'+next,'في انتظار دفع المقدم','VYLO Christmas 2027',requestId];
    sheet.getRange(next,1,1,18).setValues([row]);
    sheet.getRange(next,2).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    SpreadsheetApp.flush();
    return {ok:true,orderId:id,total:570,deposit:100,remainingAfterDeposit:470};
  } finally {lock.releaseLock();}
}
function doPost(e) {
  let requestId='',result={ok:false,message:'تعذر تأكيد تسجيل الطلب. أعد المحاولة بنفس البيانات.'};
  try {
    if(!e||!e.parameter||!e.parameter.payload||e.parameter.payload.length>12000)throw new Error('طلب غير صحيح');
    const input=JSON.parse(e.parameter.payload);requestId=String(input.requestId||'');
    result=saveVyloOrder_(input);
  } catch(error) {result={ok:false,message:'تعذر تأكيد تسجيل الطلب. راجع البيانات أو أعد المحاولة.'};}
  const data=JSON.stringify({source:'vylo-order-result',requestId,result}).replace(/</g,'\\u003c');
  return HtmlService.createHtmlOutput('<!doctype html><script>window.top.postMessage('+data+','+JSON.stringify(VYLO_ORIGIN)+');</script>').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function doGet() { return ContentService.createTextOutput('VYLO order receiver ready'); }
