'use strict';
const GOVERNORATES=['القاهرة','الجيزة','الإسكندرية','القليوبية','المنوفية','الشرقية','الغربية','الدقهلية','البحيرة','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','مطروح','الفيوم','بني سويف','المنيا','أسيوط','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','شمال سيناء','جنوب سيناء'];
const config=window.VYLO_CONFIG||{whatsappNumber:'201270366874',sheetsEndpoint:'',productPrice:490,shipping:80,deposit:100};
const form=document.querySelector('#order-form'),phone=document.querySelector('#phone'),status=document.querySelector('#status'),fallback=document.querySelector('#wa-fallback');
for(const name of GOVERNORATES)document.querySelector('#governorate').add(new Option(name,name));
document.querySelector('#year').textContent=new Date().getFullYear();
form.querySelector('[type=submit]').disabled=false;
function normalizePhone(value){
 let n=String(value).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[\s()+-]/g,'');
 if(n.startsWith('0020'))n=n.slice(4);else if(n.startsWith('20'))n=n.slice(2);
 if(/^1[0125]\d{8}$/.test(n))n='0'+n;
 return /^01[0125]\d{8}$/.test(n)?n:null;
}
for(const field of form.querySelectorAll('input,select,textarea'))field.addEventListener('input',()=>field.setCustomValidity(''));
function trackSafely(method,...args){try{window.VYLO_TRACKING?.[method]?.(...args);}catch{/* Analytics must never block ordering. */}}
function saveSheetOrder(order,requestId){
 if(!config.sheetsEndpoint)return Promise.resolve(null);
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(config.sheetsEndpoint))return Promise.reject(new Error('Invalid order endpoint'));
 return new Promise((resolve,reject)=>{
  const frame=document.createElement('iframe'),post=document.createElement('form');
  frame.name='vylo-'+requestId;frame.hidden=true;frame.title='تسجيل الطلب';post.hidden=true;post.method='POST';post.action=config.sheetsEndpoint;post.target=frame.name;
  const field=document.createElement('input');field.type='hidden';field.name='payload';field.value=JSON.stringify({requestId,order,website:''});post.append(field);
  let settled=false;
  const finish=(error,result)=>{if(settled)return;settled=true;window.removeEventListener('message',receive);clearTimeout(timer);post.remove();frame.remove();error?reject(error):resolve(result);};
  const receive=e=>{
   if(!/^https:\/\/(?:[a-z0-9-]+\.)*(?:googleusercontent\.com|script\.google\.com)$/.test(e.origin))return;
   const d=e.data;if(!d||d.source!=='vylo-order-result'||d.requestId!==requestId)return;
   const r=d.result;
   if(!r?.ok||!/^VY27-[A-Z0-9]{12}$/.test(r.orderId)||r.total!==570||r.deposit!==100||r.remainingAfterDeposit!==470)return finish(new Error('Order not confirmed'));
   finish(null,r);
  };
  const timer=setTimeout(()=>finish(new Error('Order confirmation timeout')),15000);
  window.addEventListener('message',receive);document.body.append(frame,post);
  try{HTMLFormElement.prototype.submit.call(post);}catch(error){finish(error);}
 });
}
let submitting=false,requestId='',requestSignature='';
form.addEventListener('submit',async event=>{
 event.preventDefault();if(submitting)return;
 const normalized=normalizePhone(phone.value);phone.setCustomValidity(normalized?'':'اكتب رقم موبايل مصري صحيح من ١١ رقم.');
 const data=new FormData(form),clean=key=>String(data.get(key)||'').trim().replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ');
 for(const key of ['customer','child','city','address']){
  const field=form.elements.namedItem(key);field.setCustomValidity(clean(key).length<Number(field.minLength)?'اكتب البيانات كاملة بدون مسافات فقط.':'');
 }
 if(!form.reportValidity()||!GOVERNORATES.includes(clean('governorate')))return;
 const order={customer:clean('customer'),phone:normalized,child:clean('child'),governorate:clean('governorate'),city:clean('city'),address:clean('address'),notes:clean('notes')};
 const signature=JSON.stringify(order);
 if(signature!==requestSignature){requestSignature=signature;requestId=window.crypto?.randomUUID?.()||('vylo-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));}
 const submit=form.querySelector('[type=submit]'),originalLabel=submit.textContent;
 submitting=true;submit.disabled=true;
 try{
  let registered=null;
  if(config.sheetsEndpoint){submit.textContent='جاري تجهيز طلبك…';status.textContent='لحظات وهنفتح واتساب لاستكمال الطلب…';try{registered=await saveSheetOrder(order,requestId);}catch{/* WhatsApp remains available if sheet registration fails. */}}
  if(registered)trackSafely('lead',registered.orderId);
  const total=config.productPrice+config.shipping,remaining=total-config.deposit;
  const text=`أهلًا VYLO 🎄\nعايز أطلب مجسم الكريسماس ورأس السنة ٢٠٢٧.${registered?'\nرقم الطلب: '+registered.orderId:''}\n\nالمقاس: 30 × 40 سم\nاسم صاحب الطلب: ${order.customer}\nاسم صاحب المجسم: ${order.child}\nالموبايل: ${order.phone}\nالمحافظة: ${order.governorate}\nالمدينة / المركز: ${order.city}\nالعنوان: ${order.address}\nالملاحظات: ${order.notes||'لا يوجد'}\n\nسعر المجسم: ${config.productPrice} جنيه\nالشحن: ${config.shipping} جنيه\nالإجمالي: ${total} جنيه\nالمقدم المطلوب لتأكيد الطلب: ${config.deposit} جنيه — لم يُدفع بعد\nالمتبقي بعد دفع المقدم: ${remaining} جنيه عند الاستلام\n\nهارسل الصورة هنا، ومستعد أراجع تفاصيل التنفيذ ومدة التوصيل وأعرف طريقة دفع المقدم.`;
  const url='https://wa.me/'+config.whatsappNumber+'?text='+encodeURIComponent(text);
  fallback.href=url;fallback.hidden=false;fallback.dataset.whatsappSource='whatsapp-order-form';
  status.textContent='كمّل بإرسال الرسالة والصورة على واتساب. الطلب يتأكد بعد الاتفاق على التفاصيل ودفع المقدم.';
  trackSafely('contact','whatsapp-order-form');trackSafely('purchase');
  await new Promise(resolve=>setTimeout(resolve,200));
  try{window.location.assign(url);}catch{status.textContent='اضغط «افتح واتساب مرة تانية» لاستكمال طلبك.';}
 }finally{submitting=false;submit.disabled=false;submit.textContent=originalLabel;}
});
if('IntersectionObserver' in window)new IntersectionObserver(entries=>document.body.classList.toggle('ordering',entries[0].isIntersecting),{threshold:.1}).observe(form);
