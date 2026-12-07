/* Meta Pixel 2260775127800488 */
(function(window,document){
  if(window.VYLO_TRACKING)return;
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  try{
    window.fbq('init','2260775127800488');
    window.fbq('track','PageView');
  }catch{/* An analytics failure must not affect the storefront. */}
  const sent=new Set();
  const pageId=window.crypto?.randomUUID?.()||(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  function track(name,key,parameters={}){
    const id=name+':'+key;
    if(sent.has(id))return;
    window.fbq('track',name,{content_name:'VYLO Christmas figurine',...(name==='Contact'?{contact_method:'WhatsApp'}:{}),...parameters},{eventID:name==='Lead'?id:pageId+'-'+id});
    sent.add(id);
  }
  window.VYLO_TRACKING={
    contact(key){track('Contact',key||'whatsapp-form');},
    lead(orderId){if(orderId)track('Lead','order-'+orderId);},
    purchase(){track('Purchase','whatsapp-order-request',{value:570,currency:'EGP',content_type:'product',content_ids:['vylo-christmas-30x40'],num_items:1,order_status:'pending_deposit'});}
  };
  document.addEventListener('click',function(event){
    const link=event.target.closest?.('a[href]');
    const number=window.VYLO_CONFIG?.whatsappNumber||'201270366874';
    if(link&&link.href.startsWith('https://wa.me/'+number)){
      try{window.VYLO_TRACKING.contact(link.dataset?.whatsappSource||'whatsapp-link');}catch{/* Keep contact usable if analytics is blocked. */}
    }
  });
})(window,document);
