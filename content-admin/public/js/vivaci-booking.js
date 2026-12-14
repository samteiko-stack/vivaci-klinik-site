(() => {
  const form = document.querySelector('[data-booking-calendar]');
  if (!form) return;
  const english = document.documentElement.lang === 'en';
  const t = (sv, en) => english ? en : sv;
  const locale = english ? 'en-GB' : 'sv-SE';
  const timezone = 'Europe/Stockholm';
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone: timezone}).format(new Date());
  const addDays = (date, count) => new Date(Date.parse(date + 'T12:00:00Z') + count * 86400000).toISOString().slice(0,10);
  const formatDate = (date, options) => new Intl.DateTimeFormat(locale, {...options, timeZone: timezone}).format(new Date(date.length === 10 ? date + 'T12:00:00Z' : date));
  const dialog = document.createElement('dialog');
  dialog.className = 'campaign-booking-dialog';
  dialog.setAttribute('aria-labelledby', 'booking-dialog-title');
  dialog.innerHTML = `<div class="campaign-calendar-header"><div><h2 class="heading-style-h4" id="booking-dialog-title">${t('Välj din tid','Choose your appointment')}</h2><p class="text-size-small text-style-muted" data-booking-service></p></div><button type="button" class="campaign-calendar-close" aria-label="${t('Stäng','Close')}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
  <div data-booking-times><div class="campaign-calendar-navigation"><button type="button" class="button is-secondary is-small" data-booking-prev aria-label="${t('Föregående vecka','Previous week')}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg></button><span class="text-size-small" data-booking-range></span><button type="button" class="button is-secondary is-small" data-booking-next aria-label="${t('Nästa vecka','Next week')}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg></button></div><div class="campaign-calendar-days" role="group" aria-label="${t('Datum','Date')}"></div><p class="text-size-small text-style-muted" data-booking-status role="status" aria-live="polite"></p><div class="campaign-calendar-slots" role="group" aria-label="${t('Lediga tider','Available appointments')}"></div><button type="button" class="button is-secondary is-small" data-booking-retry hidden>${t('Försök igen','Try again')}</button></div>
  <div data-booking-review hidden><h3 class="heading-style-h6">${t('Ditt val','Your selection')}</h3><dl class="campaign-booking-summary"></dl><p class="text-size-small text-style-muted">${t('Logga in och anslut klinikens Bokadirekt-konto i admin för att aktivera bokningsbekräftelse.','Connect the clinic’s Bokadirekt account in admin to enable booking confirmation.')}</p><div class="button-group"><button type="button" class="button is-secondary is-small" data-booking-back>${t('Ändra tid','Change appointment')}</button><button type="button" class="button is-small" disabled>${t('Bekräfta bokning','Confirm appointment')}</button></div></div>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const times = find('[data-booking-times]');
  const review = find('[data-booking-review]');
  const days = find('.campaign-calendar-days');
  const slots = find('.campaign-calendar-slots');
  const status = find('[data-booking-status]');
  const retry = find('[data-booking-retry]');
  const prev = find('[data-booking-prev]');
  const next = find('[data-booking-next]');
  const firstWeek = addDays(today, -((new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7));
  let week = firstWeek, date = today, availability = [], service, controller, returnFocus;
  function dayButtons() {
    days.replaceChildren();
    for (let i = 0; i < 7; i++) {
      const value = addDays(week, i);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'campaign-calendar-day';
      button.setAttribute('aria-label', formatDate(value, {dateStyle:'full'}));
      button.setAttribute('aria-pressed', String(value === date));
      button.disabled = value < today || value > addDays(today,90);
      const label = document.createElement('span');
      label.className = 'text-size-small';
      label.textContent = formatDate(value, {weekday:'short'});
      const number = document.createElement('strong');
      number.textContent = formatDate(value, {day:'numeric'});
      button.append(label, number);
      button.addEventListener('click', () => { date = value; dayButtons(); renderSlots(); });
      days.append(button);
    }
    find('[data-booking-range]').textContent = `${formatDate(week, {day:'numeric', month:'short'})} – ${formatDate(addDays(week,6), {day:'numeric', month:'short',year:'numeric'})}`;
    prev.disabled = week <= firstWeek;
    next.disabled = addDays(week,7) > addDays(today,90);
  }
  function renderSlots() {
    slots.replaceChildren();
    if (!service) return;
    const visible = availability.filter(slot => new Intl.DateTimeFormat('sv-SE', {timeZone:timezone}).format(new Date(slot.start)) === date && Date.parse(slot.start) > Date.now());
    status.textContent = visible.length ? t('Alla tider visas i svensk tid.','All appointments use Swedish local time.') : t('Inga lediga tider den här dagen. Välj ett annat datum.','No appointments on this day. Choose another date.');
    // The clinic can have several practitioners available at the same time.
    const unique = new Map(visible.map(slot => [slot.start, slot]));
    for (const slot of unique.values()) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button is-secondary is-small';
      button.textContent = formatDate(slot.start, {hour:'2-digit',minute:'2-digit'});
      button.addEventListener('click', () => showReview(slot));
      slots.append(button);
    }
  }
  function showReview(slot) {
    const summary = find('.campaign-booking-summary');
    summary.replaceChildren();
    const rows = [
      [t('Behandling','Service'), service.name],
      [t('Tid','Appointment'), formatDate(slot.start, {dateStyle:'long', timeStyle:'short'})],
      [t('Längd','Duration'), `${slot.duration} min`],
      [t('Pris hos Bokadirekt','Bokadirekt price'), `${service.price.toLocaleString(locale)} kr`],
      [t('Namn','Name'), form.querySelector('#campaign-name').value],
      [t('E-post','Email'), form.querySelector('#campaign-email').value],
      [t('Telefon','Phone'), form.querySelector('#campaign-phone').value],
    ];
    for (const [label, value] of rows) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label; dd.textContent = value; summary.append(dt,dd);
    }
    times.hidden = true;
    review.hidden = false;
    find('[data-booking-back]').focus();
  }
  async function load() {
    controller?.abort();
    controller = new AbortController();
    const request = controller;
    service = undefined;
    availability = [];
    slots.replaceChildren();
    retry.hidden = true;
    status.textContent = t('Hämtar lediga tider…','Loading available appointments…');
    slots.setAttribute('aria-busy','true');
    dayButtons();
    try {
      const response = await fetch(`${form.dataset.bookingCalendar}?date=${week < today ? today : week}`, {signal:request.signal, cache:'no-store'});
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || t('Kunde inte hämta tider.','Unable to load appointments.'));
      if (request.signal.aborted) return;
      service = body.service;
      availability = body.slots;
      find('[data-booking-service]').textContent = `${service.name} · ${service.duration} min · ${service.price.toLocaleString(locale)} kr`;
      renderSlots();
    } catch (error) {
      if (request.signal.aborted) return;
      status.textContent = english ? 'Unable to load appointments. Please try again.' : error.message;
      retry.hidden = false;
    } finally { if (!request.signal.aborted) slots.setAttribute('aria-busy','false'); }
  }
  prev.addEventListener('click', () => {week = addDays(week,-7); date = week < today ? today : week; void load();});
  next.addEventListener('click', () => {week = addDays(week,7); date = week < today ? today : week; void load();});
  retry.addEventListener('click', () => void load());
  find('[data-booking-back]').addEventListener('click', () => {review.hidden = true; times.hidden = false; void load();});
  find('.campaign-calendar-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { controller?.abort(); returnFocus?.focus(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    returnFocus = document.activeElement;
    review.hidden = true;
    times.hidden = false;
    dialog.showModal();
    void load();
  });
})();
