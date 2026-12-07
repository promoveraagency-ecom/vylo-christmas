const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function harness({trackingThrows=false,endpoint='',sheetReply=true,navigationThrows=false}={}){
 const events=[],urls=[],handlers={},listeners={},timers={};
 const values={customer:'عميل اختبار',phone:'01000000000',child:'اسم اختبار',governorate:'القاهرة',city:'مدينة اختبار',address:'عنوان اختبار فقط رقم ١',notes:''};
 const mins={customer:2,child:2,city:2,address:10};
 const fields=Object.fromEntries(Object.entries(values).map(([name,value])=>[name,{name,value,minLength:mins[name]||0,message:'',setCustomValidity(v){this.message=v;},addEventListener(type,fn){this.onInput=fn;}}]));
 const submit={textContent:'استكمل طلبك على واتساب',disabled:true},fallback={hidden:true,dataset:{}},status={},gov={options:[],add(v){this.options.push(v);}},year={};
 const form={elements:{namedItem:n=>fields[n]},querySelector:()=>submit,querySelectorAll:()=>Object.values(fields),addEventListener:(type,fn)=>handlers[type]=fn,reportValidity:()=>Object.values(fields).every(f=>!f.message&&(f.name==='notes'||f.value.length>=Math.max(f.minLength,1)))};
 const config={whatsappNumber:'201270366874',sheetsEndpoint:endpoint,productPrice:490,shipping:80,deposit:100};
 const win={VYLO_CONFIG:config,crypto:{randomUUID:()=> '00000000-0000-4000-8000-000000000001'},location:{assign:u=>{if(navigationThrows)throw Error('blocked');urls.push(u);}},addEventListener:(n,f)=>listeners[n]=f,removeEventListener:n=>delete listeners[n]};
 const map={'#order-form':form,'#phone':fields.phone,'#status':status,'#wa-fallback':fallback,'#governorate':gov,'#year':year};
 const document={querySelector:s=>map[s],addEventListener:(n,f)=>listeners[n]=f,body:{append(){},classList:{toggle(){}}},createElement:tag=>({tag,children:[],append(v){this.children.push(v);},remove(){}})};
 const ctx=vm.createContext({window:win,document,Option:function(text,value){this.text=text;this.value=value;},FormData:class{get(n){return fields[n]?.value;}},HTMLFormElement:{prototype:{submit(){if(sheetReply){const req=JSON.parse(this.children[0].value);queueMicrotask(()=>listeners.message?.({origin:'https://script.google.com',data:{source:'vylo-order-result',requestId:req.requestId,result:{ok:true,orderId:'VY27-ABCDEF123456',total:570,deposit:100,remainingAfterDeposit:470}}}));}}}},setTimeout:(fn,ms)=>{if(ms===200)queueMicrotask(fn);else timers[ms]=fn;return ms;},clearTimeout:()=>{}});
 win.fbq=(...args)=>{events.push(args);if(trackingThrows&&args[1]!=='PageView')throw Error('analytics blocked');};
 vm.runInContext(fs.readFileSync(path.join(root,'meta-pixel.js'),'utf8'),ctx);
 vm.runInContext(fs.readFileSync(path.join(root,'order-form.js'),'utf8'),ctx);
 return {events,urls,fields,submit,fallback,status,gov,win,ctx,listeners,timers,send:()=>handlers.submit({preventDefault(){}})};
}
test('valid order reaches the new WhatsApp number with correct totals and Unicode data',async()=>{
 const h=harness();await h.send();const url=new URL(h.urls[0]);assert.equal(url.pathname,'/201270366874');
 const text=url.searchParams.get('text');assert.match(text,/الإجمالي: 570 جنيه/);assert.match(text,/470 جنيه/);assert.match(text,/لم يُدفع بعد/);assert.match(text,/عميل اختبار/);assert.equal(h.gov.options.length,27);assert.equal(h.submit.disabled,false);
 const purchase=h.events.filter(e=>e[1]==='Purchase');assert.equal(purchase.length,1);assert.equal(purchase[0][2].value,570);assert.equal(purchase[0][2].currency,'EGP');assert.doesNotMatch(JSON.stringify(purchase),/عميل اختبار|01000000000|عنوان اختبار/);
});
test('Egyptian Arabic, Persian and international mobile formats normalize',()=>{
 const h=harness();for(const n of ['٠١٢٧٠٣٦٦٨٧٤','۰۱۲۷۰۳۶۶۸۷۴','+20 127 036 6874','00201270366874','1270366874'])assert.equal(vm.runInContext(`normalizePhone(${JSON.stringify(n)})`,h.ctx),'01270366874');
});
test('invalid phone and whitespace-only names never navigate or count a purchase',async()=>{
 for(const [key,value] of [['phone','123'],['customer','   '],['address','          ']]){const h=harness();h.fields[key].value=value;await h.send();assert.equal(h.urls.length,0);assert.equal(h.events.filter(e=>e[1]==='Purchase').length,0);}
});
test('correcting a field clears its validation error',async()=>{
 const h=harness();h.fields.customer.value='  ';await h.send();assert.ok(h.fields.customer.message);h.fields.customer.value='اسم صحيح';h.fields.customer.onInput();await h.send();assert.equal(h.urls.length,1);
});
test('analytics failure never blocks WhatsApp ordering',async()=>{const h=harness({trackingThrows:true});await h.send();assert.equal(h.urls.length,1);});
test('repeated submit or fallback click cannot duplicate Purchase or form Contact',async()=>{
 const h=harness();await Promise.all([h.send(),h.send()]);assert.equal(h.urls.length,1);await h.send();
 h.listeners.click({target:{closest:()=>({href:h.fallback.href,dataset:h.fallback.dataset})}});
 assert.equal(h.events.filter(e=>e[1]==='Purchase').length,1);assert.equal(h.events.filter(e=>e[1]==='Contact').length,1);
});
test('blocked navigation keeps a usable fallback on the new number',async()=>{const h=harness({navigationThrows:true});await h.send();assert.equal(h.fallback.hidden,false);assert.match(h.fallback.href,/wa.me\/201270366874/);});
test('sheet receipt triggers Lead and includes the confirmed order ID in WhatsApp',async()=>{
 const h=harness({endpoint:'https://script.google.com/macros/s/test-deployment/exec'});await h.send();assert.equal(h.events.filter(e=>e[1]==='Lead').length,1);assert.match(new URL(h.urls[0]).searchParams.get('text'),/VY27-ABCDEF123456/);
});
test('sheet timeout keeps WhatsApp available without claiming a saved Lead',async()=>{
 const h=harness({endpoint:'https://script.google.com/macros/s/test-deployment/exec',sheetReply:false});const pending=h.send();h.timers[15000]();await pending;assert.equal(h.urls.length,1);assert.equal(h.events.filter(e=>e[1]==='Lead').length,0);
});
test('every local HTML asset exists and all WhatsApp links use the new destination',()=>{
 for(const name of ['index.html','christmas.html']){
  const html=fs.readFileSync(path.join(root,name),'utf8');assert.doesNotMatch(html,/201289726522/);assert.match(html,/site-config.js/);assert.match(html,/order-form.js/);
  for(const [,asset] of html.matchAll(/(?:src|href)="([^"#?]+)(?:\?[^" ]*)?"/g)){if(!/^(https?:|#)/.test(asset))assert.ok(fs.existsSync(path.join(root,asset)),asset);}
 }
});
