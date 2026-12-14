(() => {
  const accordions = new WeakMap();
  function setExpanded(details, expanded) {
    const state = accordions.get(details);
    if (state.expanded === expanded) return;
    state.expanded = expanded;
    const start = details.getBoundingClientRect().height;
    if (state.animation) {
      state.animation.onfinish = null;
      state.animation.cancel();
    }
    details.classList.toggle('is-collapsing', !expanded);
    details.querySelector('summary').setAttribute('aria-expanded', String(expanded));
    details.open = expanded;
    const end = details.getBoundingClientRect().height;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !details.animate) return;
    // Keep the content rendered until the closing animation finishes.
    details.open = true;
    state.animation = details.animate([
      {height: start + 'px'}, {height: end + 'px'}
    ], {duration: 200, easing: 'ease-in-out', fill: 'both'});
    state.animation.onfinish = () => {
      details.open = expanded;
      state.animation.cancel();
      state.animation = null;
    };
  }
  document.querySelectorAll('details.faq3_accordion, details[data-zone]').forEach(details => {
    details.removeAttribute('name');
    accordions.set(details, {expanded: details.open, animation: null});
    details.querySelector('summary').setAttribute('aria-expanded', String(details.open));
    if (details.matches('.faq3_accordion')) {
      details.querySelector('summary').addEventListener('click', event => {
        event.preventDefault();
        setExpanded(details, !accordions.get(details).expanded);
      });
    }
  });
  const zones = [...document.querySelectorAll('details[data-zone]')];
  if (zones.length) {
    const plate = document.querySelector('.campaign-plate');
    if (plate && 'IntersectionObserver' in window) {
      const entrance = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          plate.classList.add('in-view');
          entrance.disconnect();
        }
      }, {threshold:0.25});
      entrance.observe(plate);
    }
    const pins = document.querySelectorAll('[data-campaign-area]');
    const interest = document.getElementById('campaign-interest');
    const menu = document.getElementById('campaign-options');
    const choices = menu ? [...menu.querySelectorAll('[role="option"]')] : [];
    const value = document.getElementById('campaign-interest-value');
    function selectArea(index) {
      zones.forEach(zone => setExpanded(zone, zone.dataset.zone === index));
      pins.forEach(pin => pin.setAttribute('aria-pressed', String(pin.dataset.campaignArea === index)));
      choices.forEach(choice => {
        const selected = choice.dataset.value === index;
        choice.setAttribute('aria-selected', String(selected));
        if (selected) value.textContent = choice.firstElementChild.textContent;
      });
    }
    zones.forEach(zone => zone.querySelector('summary').addEventListener('click', event => {
      event.preventDefault();
      selectArea(zone.dataset.zone);
    }));
    pins.forEach(pin => pin.addEventListener('click', () => selectArea(pin.dataset.campaignArea)));
    if (interest && menu && choices.length) {
      function closeMenu() {
        menu.hidden = true;
        interest.setAttribute('aria-expanded', 'false');
      }
      function openMenu() {
        menu.hidden = false;
        interest.setAttribute('aria-expanded', 'true');
        const rect = interest.getBoundingClientRect();
        menu.classList.toggle('opens-above', innerHeight - rect.bottom < menu.offsetHeight + 8 && rect.top > innerHeight - rect.bottom);
        menu.querySelector('[aria-selected="true"]').focus({preventScroll:true});
      }
      interest.addEventListener('click', () => menu.hidden ? openMenu() : closeMenu());
      interest.addEventListener('keydown', event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          openMenu();
        }
      });
      menu.addEventListener('click', event => {
        const choice = event.target.closest('[role="option"]');
        if (!choice) return;
        selectArea(choice.dataset.value);
        closeMenu();
        interest.focus({preventScroll:true});
      });
      menu.addEventListener('keydown', event => {
        const index = choices.indexOf(document.activeElement);
        let next;
        switch (event.key) {
          case 'Escape':
            event.preventDefault();
            closeMenu();
            interest.focus({preventScroll:true});
            return;
          case 'ArrowDown': next = Math.min(index + 1, choices.length - 1); break;
          case 'ArrowUp': next = Math.max(index - 1, 0); break;
          case 'Home': next = 0; break;
          case 'End': next = choices.length - 1; break;
          default:
            if (event.key.trim().length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
            next = choices.findIndex(choice => choice.textContent.trim().toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));
        }
        if (next >= 0) { event.preventDefault(); choices[next].focus(); }
      });
      const picker = interest.closest('.campaign-picker');
      picker.addEventListener('focusout', event => {
        if (!picker.contains(event.relatedTarget)) closeMenu();
      });
      document.addEventListener('pointerdown', event => {
        if (!menu.hidden && !picker.contains(event.target)) closeMenu();
      });
    }
  }
  const header = document.getElementById('campaign-header');
  if (header) {
    const links = [...header.querySelectorAll('nav a')];
    const sections = [...new Set(links.map(link => document.getElementById(link.hash.slice(1))))].filter(Boolean);
    const menu = header.querySelector('.campaign-menu');
    function refresh() {
      const current = sections.filter(section => section.getBoundingClientRect().top <= header.offsetHeight + 60).pop();
      links.forEach(link => {
        if (link.hash === '#' + current?.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    document.addEventListener('click', event => {
      if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
    let pending = false;
    function scheduleRefresh() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; refresh(); });
    }
    window.addEventListener('scroll', scheduleRefresh, {passive:true});
    window.addEventListener('resize', scheduleRefresh);
    refresh();
  }
  const form = document.querySelector('[data-campaign-form]');
  if (form) {
    form.addEventListener('submit', event => {
      if (form.dataset.bookingCalendar) return;
      event.preventDefault();
      // Contact details stay on this page until the booking API is connected.
      window.location.assign(form.dataset.bookingUrl);
    });
    form.querySelector('[type="submit"]').disabled = false;
  }
})();
