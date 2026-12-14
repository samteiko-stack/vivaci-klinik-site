(() => {
  document.querySelectorAll('[data-vivaci-disclosure]').forEach(details => {
    const summary = details.querySelector('summary');
    let expanded = details.open;
    let animation;
    summary.setAttribute('role','button');
    summary.setAttribute('aria-expanded',String(expanded));
    summary.addEventListener('click', event => {
      event.preventDefault();
      const start = details.getBoundingClientRect().height;
      if (animation) {
        animation.onfinish = null;
        animation.cancel();
      }
      expanded = !expanded;
      summary.setAttribute('aria-expanded',String(expanded));
      details.classList.toggle('is-closing',!expanded);
      details.open = expanded;
      const end = details.getBoundingClientRect().height;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !details.animate) return;
      details.open = true;
      animation = details.animate([{height:start+'px'},{height:end+'px'}],{duration:200,easing:'ease-in-out',fill:'both'});
      animation.onfinish = () => {
        details.open = expanded;
        animation.cancel();
        animation = undefined;
      };
    });
  });
})();

(() => {
  const root = document.querySelector('[data-results-gallery]');
  if (!root) return;
  const disclosure = root.querySelector('.results-filter');
  const selection = root.querySelector('[data-results-selection]');
  const count = root.querySelector('[data-results-count]');
  const empty = root.querySelector('[data-results-empty]');
  const choices = Array.from(root.querySelectorAll('[data-result-filter]'));
  const cards = Array.from(root.querySelectorAll('[data-result-treatment]'));
  function apply(key, updateUrl) {
    const choice = choices.find(button => button.dataset.resultFilter === key) || choices[0];
    key = choice.dataset.resultFilter;
    let visible = 0;
    choices.forEach(button => button.setAttribute('aria-pressed',String(button===choice)));
    cards.forEach(card => {
      card.hidden = Boolean(key && card.dataset.resultTreatment !== key);
      if (!card.hidden) {
        visible++;
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches && card.animate) card.animate([{opacity:0},{opacity:1}],{duration:200});
      }
    });
    selection.textContent = choice.textContent;
    count.textContent = `${visible} ${visible===1?count.dataset.singular:count.dataset.plural}`;
    empty.hidden = visible > 0;
    disclosure.open = false;
    if (updateUrl) {
      const address = new URL(location.href);
      if (key) address.searchParams.set('behandling',key); else address.searchParams.delete('behandling');
      history.pushState(null,'',address);
      disclosure.querySelector('summary').focus({preventScroll:true});
    }
  }
  choices.forEach(button => button.addEventListener('click',()=>apply(button.dataset.resultFilter,true)));
  disclosure.addEventListener('keydown',event => {
    if (event.key==='Escape') { disclosure.open=false; disclosure.querySelector('summary').focus(); }
  });
  document.addEventListener('click',event=>{ if (!disclosure.contains(event.target)) disclosure.open=false; });
  addEventListener('popstate',()=>apply(new URL(location.href).searchParams.get('behandling') || '',false));
})();

(() => {
  const page = document.querySelector('.information-page');
  if (!page) return;
  const legacyTargets = Array.from(document.querySelectorAll('[data-section-alias]'));
  function followLegacyAnchor() {
    let name;
    try { name = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = legacyTargets.find(element => element.dataset.sectionAlias.split(/\s+/).includes(name));
    if (!name || !target) return;
    history.replaceState(history.state,'',location.pathname+location.search+'#'+target.id);
    target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  followLegacyAnchor();
  addEventListener('hashchange',followLegacyAnchor);
  page.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const destination = new URL(link.href, location.href);
    if (destination.origin === location.origin && destination.pathname === location.pathname && destination.hash && document.getElementById(destination.hash.slice(1))) {
      // Native anchors respect scroll-margin and keep headings clear of the fixed nav.
      event.stopPropagation();
    }
  }, true);
})();
