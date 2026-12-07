const SHEETS_ENDPOINT='PASTE_DEPLOYMENT_EXEC_URL_HERE';
function saveSheetOrder(order,requestId) {
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(SHEETS_ENDPOINT))return Promise.reject(new Error('خدمة تسجيل الطلبات غير مفعّلة بعد.'));
  return new Promise((resolve,reject)=>{
    const frame=document.createElement('iframe'),post=document.createElement('form');
    frame.name='vylo-'+requestId;frame.hidden=true;post.hidden=true;post.method='POST';post.action=SHEETS_ENDPOINT;post.target=frame.name;
    const field=document.createElement('input');field.type='hidden';field.name='payload';field.value=JSON.stringify({requestId,order,website:''});post.append(field);
    let settled=false;
    const cleanup=()=>{window.removeEventListener('message',receive);clearTimeout(timer);post.remove();frame.remove();};
    const finish=(error,result)=>{if(settled)return;settled=true;cleanup();error?reject(error):resolve(result);};
    const receive=e=>{
      if(!/^https:\/\/(?:[a-z0-9-]+\.)*(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin))return;
      const data=e.data;if(!data||data.source!=='vylo-order-result'||data.requestId!==requestId)return;
      const result=data.result;
      if(!result||!result.ok||!/^VY27-[A-Z0-9]{12}$/.test(result.orderId)||result.total!==570||result.deposit!==100||result.remainingAfterDeposit!==470)return finish(new Error(result?.message||'تعذر تأكيد تسجيل الطلب.'));
      finish(null,result);
    };
    const timer=setTimeout(()=>finish(new Error('لم نتأكد من التسجيل بسبب بطء الاتصال. جرّب مرة أخرى بنفس البيانات؛ نفس المحاولة لا تُسجّل مرتين.')),65000);
    window.addEventListener('message',receive);document.body.append(frame,post);HTMLFormElement.prototype.submit.call(post);
  });
}
let sending=false,requestId='',requestSignature='';
'use strict';
const GOVERNORATES = ['القاهرة','الجيزة','الإسكندرية','القليوبية','المنوفية','الشرقية','الغربية','الدقهلية','البحيرة','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','مطروح','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','شمال سيناء','جنوب سيناء'];
const form=document.querySelector('#order-form'),phone=document.querySelector('#phone');
for(const name of GOVERNORATES)document.querySelector('#governorate').add(new Option(name,name));
document.querySelector('#year').textContent=new Date().getFullYear();
function normalizePhone(value){let n=String(value).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[\s()+-]/g,'');if(n.startsWith('0020'))n=n.slice(4);else if(n.startsWith('20'))n=n.slice(2);if(/^1[0125]\d{8}$/.test(n))n='0'+n;return /^01[0125]\d{8}$/.test(n)?n:null;}
phone.addEventListener('input',()=>phone.setCustomValidity(''));
form.addEventListener('submit',async event=>{event.preventDefault();if(sending)return;event.preventDefault();const normalized=normalizePhone(phone.value);phone.setCustomValidity(normalized?'':'اكتب رقم موبايل مصري صحيح من ١١ رقم.');if(!form.reportValidity())return;const data=new FormData(form),clean=key=>String(data.get(key)||'').trim();for(const key of ['customer','child','city','address']){const field=form.elements.namedItem(key);field.setCustomValidity(clean(key).length<Number(field.minLength)?'اكتب البيانات كاملة بدون مسافات فقط.':'');field.addEventListener('input',()=>field.setCustomValidity(''),{once:true});}if(!form.reportValidity())return;if(!GOVERNORATES.includes(clean('governorate')))return;const order={customer:clean('customer'),phone:normalized,child:clean('child'),governorate:clean('governorate'),city:clean('city'),address:clean('address'),notes:clean('notes')};const signature=JSON.stringify(order);if(signature!==requestSignature){requestSignature=signature;requestId=crypto.randomUUID();}sending=true;const submit=form.querySelector('[type=submit]');submit.disabled=true;const label=submit.innerHTML;submit.textContent='جاري تسجيل طلبك…';const fields=[...form.querySelectorAll('input,select,textarea')];fields.forEach(f=>f.disabled=true);document.querySelector('#status').textContent='جاري حفظ الطلب، ثم هنفتح واتساب…';let registered;try{registered=await saveSheetOrder(order,requestId);}catch(error){document.querySelector('#status').textContent=error.message;return;}finally{sending=false;submit.disabled=false;submit.innerHTML=label;fields.forEach(f=>f.disabled=false);}window.VYLO_TRACKING?.lead(registered.orderId);const text=`أهلًا VYLO 🎄\nعايز أطلب مجسم الكريسماس ورأس السنة ٢٠٢٧.\nرقم الطلب: ${registered.orderId}\n\nالمقاس: 30 × 40 سم\nاسم صاحب الطلب: ${clean('customer')}\nاسم صاحب المجسم: ${clean('child')}\nالموبايل: ${normalized}\nالمحافظة: ${clean('governorate')}\nالمدينة / المركز: ${clean('city')}\nالعنوان: ${clean('address')}\nالملاحظات: ${clean('notes')||'لا يوجد'}\n\nسعر المجسم: 490 جنيه\nالشحن: 80 جنيه\nالإجمالي: 570 جنيه\nالمقدم المطلوب لتأكيد الطلب: 100 جنيه — لم يُدفع بعد\nالمتبقي بعد دفع المقدم: 470 جنيه عند الاستلام\n\nهارسل الصورة هنا، ومستعد أراجع تفاصيل التنفيذ ومدة التوصيل وأعرف طريقة دفع المقدم.`;const url='https://wa.me/201270366874?text='+encodeURIComponent(text);const fallback=document.querySelector('#wa-fallback');fallback.href=url;fallback.hidden=false;document.querySelector('#status').textContent='كمّل بإرسال الرسالة والصورة على واتساب. الطلب يتأكد بعد الاتفاق على التفاصيل ودفع المقدم.';window.VYLO_TRACKING?.contact('whatsapp-order-form');window.VYLO_TRACKING?.purchase();window.location.assign(url);});
if('IntersectionObserver' in window)new IntersectionObserver(entries=>document.body.classList.toggle('ordering',entries[0].isIntersecting),{threshold:.1}).observe(form);
