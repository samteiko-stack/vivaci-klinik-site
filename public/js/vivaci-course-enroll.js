/** Course applications: keep the selected session through validation and durable submission. */
(function () {
  if (window.__vivaciCourseEnrollLoaded) return;
  window.__vivaciCourseEnrollLoaded = true;
  var months = {jan:1,feb:2,mar:3,apr:4,maj:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dec:12};
  var dialog, lastFocus, drafts = new Map();
  function english() { return document.documentElement.lang === 'en'; }
  function t(sv,en) { return english()?en:sv; }
  function escape(value) { return String(value || '').replace(/[&<>"']/g,function(char){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];}); }
  function dateKey(label) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(label)) { var isoDate=new Date(label+'T12:00:00Z'); return !isNaN(isoDate.getTime()) && isoDate.toISOString().slice(0,10)===label?label:''; }
    var parts = label.toLowerCase().replace(/[,\.]/g,'').trim().split(/\s+/);
    if (parts.length!==3) return '';
    var month = months[parts[1]] || months[parts[0]], day = Number(months[parts[0]]?parts[1]:parts[0]), year = Number(parts[2]);
    if (!month || !day || !year) return '';
    var date = new Date(Date.UTC(year,month-1,day));
    if (date.getUTCMonth()!==month-1 || date.getUTCDate()!==day) return '';
    return year+'-'+String(month).padStart(2,'0')+'-'+String(day).padStart(2,'0');
  }
  function today() { return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Stockholm',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }
  function slug() { return document.documentElement.getAttribute('data-vivaci-course-hydrated') || document.documentElement.getAttribute('data-vivaci-course-loaded') || location.pathname.split('/').filter(Boolean).pop(); }
  function title() { return document.documentElement.getAttribute('data-vivaci-course-title') || (document.querySelector('[data-vivaci-field="hero-title"]') || {}).textContent || 'Vivaci Academy'; }
  function sessions() {
    return Array.from(document.querySelectorAll('[data-vivaci-course-enroll][data-course-date]')).map(function(link){return {date:dateKey(link.getAttribute('data-course-date')||''),label:link.getAttribute('data-course-date')||'',time:link.getAttribute('data-course-time')||'',waitlist:/reserv|wait|full|slut|^0\s/i.test(link.getAttribute('data-course-seats')||'')};}).filter(function(row){return row.date>=today();});
  }
  function updateLinks() {
    document.querySelectorAll('[data-vivaci-course-enroll][data-course-date]').forEach(function(link){
      var date=dateKey(link.getAttribute('data-course-date')||''), row=link.closest('.career21_item');
      if (row) row.hidden=!date || date<today();
      var seats=link.getAttribute('data-course-seats') || (row && row.querySelectorAll('.career21_job-detail div:last-child')[1] || {}).textContent || '';
      link.setAttribute('data-course-seats',seats);
      link.href=location.pathname+'#'+t('kursanmalan','course-application');
      link.textContent=/reserv|wait|full|slut|^0\s/i.test(seats)?t('Anmäl till reservlista','Join waitlist'):t('Ansök till kursen','Apply for this course');
      link.setAttribute('aria-haspopup','dialog');
    });
    var list=document.querySelector('[data-vivaci-field="dates-list"]');
    if (!list) return;
    list.id=t('kurstillfallen','course-dates');
    var upcoming=sessions().length;
    document.querySelectorAll('[data-vivaci-course-scroll-dates]').forEach(function(link){
      link.href=location.pathname+'#'+(upcoming?list.id:t('kursanmalan','course-application'));
      var label=link.querySelector('div,span');
      if (label) label.textContent=upcoming?t('Se tillgängliga datum','View available dates'):t('Anmäl intresse för nästa kurs','Register interest in the next course');
    });
    var bottomBody=document.querySelector('[data-vivaci-field="course-bottom-body"]');
    if (bottomBody) bottomBody.textContent=upcoming?t('Välj ett tillfälle i listan och skicka din anmälan. Vi kontaktar dig för att bekräfta behörighet och plats.','Choose a date from the list and submit your application. We will contact you to confirm eligibility and availability.'):t('Anmäl ditt intresse så kontaktar vi dig om kommande datum och behörighetskrav.','Register your interest and we will contact you about upcoming dates and eligibility.');
    if (upcoming) { var empty=list.querySelector('[data-course-dates-empty]'); if (empty) empty.remove(); }
    if (!upcoming && !list.querySelector('[data-course-dates-empty]')) {
      var message=document.createElement('p'); message.className='text-size-small text-style-muted'; message.setAttribute('data-course-dates-empty','');
      message.textContent=t('Nya kurstillfällen planeras. Anmäl ditt intresse så kontaktar vi dig.','New course dates are being planned. Register your interest and we will contact you.'); list.appendChild(message);
    }
  }
  function field(name,label,type,placeholder,autocomplete,required) {
    return '<div class="form_field-wrapper"><label class="text-size-small text-style-muted" for="enroll-'+name+'">'+label+'</label><input class="form_input w-input" id="enroll-'+name+'" name="'+name+'" type="'+type+'" placeholder="'+placeholder+'" autocomplete="'+autocomplete+'" maxlength="'+(name==='email'?254:name==='name'?120:name==='phone'?40:160)+'"'+(required===false?'':' required')+'></div>';
  }
  function close() {
    if (dialog.querySelector('[aria-busy="true"]')) return;
    dialog.close();
  }
  function ensureDialog() {
    if (dialog) return;
    dialog=document.getElementById(t('kursanmalan','course-application'))||document.createElement('dialog'); dialog.className='vivaci-application-dialog'; dialog.id=t('kursanmalan','course-application');
    dialog.setAttribute('aria-labelledby','vivaci-enroll-title'); document.body.appendChild(dialog);
    dialog.addEventListener('click',function(event){if(event.target===dialog || event.target.closest('[data-enroll-close]')) close();});
    dialog.addEventListener('cancel',function(event){if(dialog.querySelector('[aria-busy="true"]')) event.preventDefault();});
    dialog.addEventListener('close',function(){
      var form=dialog.querySelector('form'); if(form) drafts.set(slug(),Object.fromEntries(new FormData(form)));
      document.documentElement.classList.remove('vivaci-quiz-open'); if(lastFocus && lastFocus.isConnected) lastFocus.focus({preventScroll:true});
    });
  }
  function sessionFields(chosen) {
    if (chosen) return '<div class="vivaci-enroll-session"><div class="vivaci-enroll-session-copy"><p class="text-size-small text-style-muted">'+t('Valt kurstillfälle','Selected session')+'</p><p><time datetime="'+escape(chosen.date)+'">'+escape(chosen.label)+'</time> · '+escape(chosen.time)+(chosen.waitlist?' · '+t('Reservlista','Waitlist'):'')+'</p></div></div><input type="hidden" name="date" value="'+escape(chosen.date)+'"><input type="hidden" name="time" value="'+escape(chosen.time)+'">';
    return '<div class="form_field-wrapper"><label class="text-size-small text-style-muted" for="enroll-date">'+t('Önskat datum (valfritt)','Preferred date (optional)')+'</label><input class="form_input w-input" id="enroll-date" name="date" type="date" min="'+today()+'" aria-describedby="enroll-dates-hint"><p class="text-size-small text-style-muted" id="enroll-dates-hint">'+t('Vi kontaktar dig när nästa kurstillfälle är planerat.','We will contact you when the next course date is planned.')+'</p></div>';
  }
  function openApplication(selected) {
    ensureDialog(); if(dialog.open) return;
    lastFocus=document.activeElement;
    var available=sessions(), chosen=available.find(function(row){return selected && row.date===selected.date && row.time===selected.time;});
    var roles=[['doctor','Läkare','Doctor'],['dentist','Tandläkare','Dentist'],['nurse','Sjuksköterska','Nurse'],['therapist','Hudterapeut','Skin therapist'],['manager','Klinikchef','Clinic manager'],['other','Annat','Other']];
    dialog.innerHTML='<div class="vivaci-application-panel"><button class="vivaci-application-close" type="button" data-enroll-close aria-label="'+t('Stäng','Close')+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg></button><div class="margin-bottom margin-small"><p class="text-size-small text-style-muted">Vivaci Academy</p><h2 class="heading-style-h4" id="vivaci-enroll-title">'+t('Anmälan till utbildning','Course application')+'</h2><p>'+escape(title())+'</p></div><form class="vivaci-modal-form" data-enroll-form>'+
      sessionFields(chosen)+
      '<div class="form_field-2col">'+field('name',t('Namn','Name'),'text',t('För- och efternamn','Full name'),'name')+field('email',t('E-post','Email'),'email',t('namn@exempel.se','name@example.com'),'email')+'</div><div class="form_field-2col">'+field('phone',t('Telefon','Phone'),'tel','070–123 45 67','tel')+field('organisation',t('Klinik / organisation','Clinic / organisation'),'text',t('Klinikens namn','Clinic name'),'organization')+'</div>'+
      '<fieldset class="vivaci-application-roles"><legend class="text-size-small text-style-muted">'+t('Yrkesroll','Professional role')+'</legend>'+roles.map(function(role){return '<label><input type="radio" name="role" value="'+role[0]+'" required> '+t(role[1],role[2])+'</label>';}).join('')+'</fieldset><div class="form_field-wrapper"><label class="text-size-small text-style-muted" for="enroll-message">'+t('Meddelande (valfritt)','Message (optional)')+'</label><textarea class="form_input is-text-area w-input" id="enroll-message" name="message" rows="2" maxlength="2000" placeholder="'+t('Dina frågor om utbildningen','Your questions about the course')+'"></textarea></div>'+
      '<label class="vivaci-application-consent text-size-small"><input type="checkbox" name="consent" required><span>'+t('Jag godkänner att Vivaci behandlar mina uppgifter enligt ','I agree to Vivaci processing my details according to the ')+'<a href="'+(english()?'/en':'')+'/integritetspolicy" target="_blank" rel="noopener">'+t('integritetspolicyn','privacy policy')+'</a>.</span></label><p class="text-size-small" role="alert" data-enroll-error hidden></p><button class="button w-button" type="submit">'+t('Skicka anmälan','Submit application')+'</button></form></div>';
    var form=dialog.querySelector('form');
    var draft=drafts.get(slug());
    if(draft) Object.keys(draft).forEach(function(key){var input=form.elements[key]; if(input && key!=='date' && key!=='time' && key!=='consent') input.value=draft[key];});
    if (!chosen) form.elements.date.value=draft && draft.date || '';
    var id=draft && draft.id || crypto.randomUUID();
    // Reuse the receipt ID after a network failure so retrying cannot create duplicates.
    var idInput=document.createElement('input'); idInput.type='hidden'; idInput.name='id'; idInput.value=id; form.appendChild(idInput);
    form.addEventListener('submit',async function(event){
      event.preventDefault(); if(form.getAttribute('aria-busy')==='true' || !form.reportValidity()) return;
      var error=form.querySelector('[data-enroll-error]'), button=form.querySelector('[type="submit"]');
      error.hidden=true; button.disabled=true; form.setAttribute('aria-busy','true'); button.textContent=t('Skickar…','Sending…');
      var data=Object.fromEntries(new FormData(form)); data.courseSlug=slug(); data.consent=form.elements.consent.checked;
      try {
        var response=await fetch('/api/course-applications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)});
        var result=await response.json();
        if(!response.ok || result.ok!==true) throw new Error(response.status===409?t('Kurstillfället har ändrats. Ladda om sidan och välj datum igen.','The session has changed. Reload the page and select a date again.'):response.status===429?t('För många försök. Vänta en minut och försök igen.','Too many attempts. Please wait a minute and try again.'):t('Anmälan kunde inte skickas. Dina uppgifter finns kvar, försök igen.','Your application could not be sent. Your details are kept here; please try again.'));
        drafts.delete(slug());
        dialog.querySelector('.vivaci-application-panel').innerHTML='<h2 class="heading-style-h4" id="vivaci-enroll-title" tabindex="-1">'+t('Tack för din anmälan','Thank you for your application')+'</h2><p>'+t('Din anmälan är mottagen. Vi kontaktar dig för att bekräfta behörighet och plats.','Your application has been received. We will contact you to confirm eligibility and availability.')+'</p><button type="button" class="button is-secondary w-button" data-enroll-close>'+t('Stäng','Close')+'</button>';
        dialog.querySelector('h2').focus();
      } catch(failure) {
        error.textContent=failure.name==='TimeoutError' || failure.name==='TypeError'?t('Kontrollera din anslutning och försök igen. Dina uppgifter finns kvar.','Check your connection and try again. Your details are kept here.'):failure.message;
        error.hidden=false; button.disabled=false; button.textContent=t('Skicka anmälan','Submit application'); form.removeAttribute('aria-busy');
      }
    });
    dialog.showModal(); document.documentElement.classList.add('vivaci-quiz-open');
  }
  document.addEventListener('click',function(event){
    if(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button!==0) return;
    var trigger=event.target.closest('[data-vivaci-course-enroll]'), scroll=event.target.closest('[data-vivaci-course-scroll-dates]');
    if(!trigger && !scroll) return;
    event.preventDefault(); event.stopPropagation();
    if(trigger || !sessions().length) {openApplication(trigger?{date:dateKey(trigger.getAttribute('data-course-date')||''),time:trigger.getAttribute('data-course-time')||''}:null);return;}
    var target=document.querySelector('[data-vivaci-field="dates-list"]');
    history.pushState(null,'',location.pathname+location.search+'#'+target.id);
    target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  },true);
  document.addEventListener('vivaci:course-page-ready',updateLinks);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',updateLinks); else updateLinks();
})();
