/** Public forms save privately in the admin; legacy Webflow handlers must not submit them. */
(function () {
  if(window.__vivaciPublicFormsLoaded)return;
  window.__vivaciPublicFormsLoaded=true;
  document.addEventListener('submit',async function(event){
    var form=event.target;
    if(!form.matches('.contact6_form,.footer2_form'))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(form.getAttribute('aria-busy')==='true')return;
    var en=document.documentElement.lang==='en',contact=form.matches('.contact6_form');
    function t(sv,english){return en?english:sv;}
    var values=new FormData(form),button=form.querySelector('[type="submit"]');
    var feedback=form.parentElement.querySelector('[data-inquiry-feedback]');
    if(!feedback){feedback=document.createElement('p');feedback.className='text-size-small margin-top margin-small';feedback.setAttribute('data-inquiry-feedback','');feedback.setAttribute('role','status');form.insertAdjacentElement('afterend',feedback);}
    feedback.textContent='';
    form.dataset.requestId=form.dataset.requestId||crypto.randomUUID();
    var input={id:form.dataset.requestId,kind:contact?'contact':'newsletter',locale:en?'en':'sv',email:contact?values.get('E-post'):values.get('email-2'),name:values.get('F-r--och-efternamn')||'',phone:values.get('Phone')||'',topic:values.get('Behandling')||'',message:values.get('Meddelande')||'',consent:contact?Boolean(form.querySelector('input[type="checkbox"]:checked')):true,website:values.get('website')||''};
    form.setAttribute('aria-busy','true');if(button)button.disabled=true;
    try{
      var response=await fetch('/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
      if(!response.ok)throw new Error();
      feedback.textContent=contact?t('Tack! Vi har tagit emot ditt meddelande.','Thank you! We have received your message.'):t('Tack! Du är anmäld till vårt nyhetsbrev.','Thank you! You are subscribed to our newsletter.');
      form.reset();delete form.dataset.requestId;
      if(!contact)form.style.display='none';
    }catch(_){feedback.textContent=t('Det gick inte att skicka. Försök igen eller kontakta info@vivaci.se.','Your submission could not be sent. Please try again or contact info@vivaci.se.');}
    finally{form.removeAttribute('aria-busy');if(button)button.disabled=false;}
  },true);
})();
