/**
 * Homepage concern and surgery carousels share the established card layout.
 * Exposes window.__vivaciHomeProblemsReady so Swiper init waits for slides.
 */
(function () {
  if (document.documentElement.hasAttribute("data-vivaci-rendered") && !window.__vivaciServerRendering) { window.__vivaciHomeProblemsReady = Promise.resolve(); return; }

  if (window.__vivaciHomeProblemsSliderLoaded) return;
  window.__vivaciHomeProblemsSliderLoaded = true;

  var DATA_URL = "/content/from-production/home-problems-slider.json";

  function setText(el, text) {
    if (el && text) el.textContent = text;
  }

  function fillSlide(templateSlide, item) {
    var slide = templateSlide.cloneNode(true);
    var href = item.href || "/problem/" + (item.slug || "");
    var payload = {
      name: item.name || "",
      href: href,
      image: item.image || "",
    };

    if (window.vivaciHydrateTreatmentCard) {
      window.vivaciHydrateTreatmentCard(slide, payload, { linkMode: "overlay" });
      return slide;
    }

    var card = slide.querySelector(".layout527_card-large");
    if (!card) return slide;

    var img = card.querySelector(".layout527_background-image");
    if (img && payload.image) {
      img.src = payload.image;
      img.alt = payload.name;
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.loading = "lazy";
    }

    var title = card.querySelector(".heading-medium, .heading-style-h6");
    if (title) title.textContent = payload.name;

    var overlay = document.createElement("a");
    overlay.href = href;
    overlay.className = "layout527_card-hit";
    overlay.setAttribute("aria-label", payload.name);
    card.appendChild(overlay);

    return slide;
  }

  function apply(data, root) {
    if (!root) return;
    if (!data || !Array.isArray(data.items) || !data.items.length) return;

    setText(root.querySelector('[data-vivaci-field="problems-tagline"]'), data.tagline);
    setText(root.querySelector('[data-vivaci-field="problems-heading"]'), data.heading);

    var introEl = root.querySelector('[data-vivaci-field="problems-intro"]');
    if (introEl && data.intro) {
      setText(introEl, data.intro);
    }

    var cta = root.querySelector('[data-vivaci-field="problems-cta"]');
    if (cta && data.cta) {
      if (data.cta.href) cta.href = data.cta.href;
      var ctaLabel = cta.querySelector("div");
      if (ctaLabel && data.cta.label) ctaLabel.textContent = data.cta.label;
    }

    var wrapper = root.querySelector(".swiper-tuesday .swiper-wrapper");
    if (!wrapper) return;

    var templateSlide = wrapper.querySelector(".swiper-slide");
    if (!templateSlide) return;

    wrapper.innerHTML = "";
    data.items.forEach(function (item) {
      wrapper.appendChild(fillSlide(templateSlide, item));
    });
  }

  function hydrate(root, url, surgery) {
    if (!root) return Promise.resolve();
    var req = window.vivaciFetchJson
      ? window.vivaciFetchJson(url)
      : fetch(url).then(function (res) {
          if (!res.ok) throw new Error(url + " " + res.status);
          return res.json();
        });
    return req.then(function (data) {
      if (surgery) {
        var category = (data.categories || []).find(function (cat) {
          return (cat.items || []).some(function (item) { return /^\/plastikkirurgi\/[^/]+$/.test(item.href); });
        });
        data = { items: ((category && category.items) || []).map(function (item) {
          return { name: item.label, href: item.href, image: item.image };
        }) };
        if (window.VivaciI18n && window.VivaciI18n.getLocale() === "en") {
          setText(root.querySelector('[data-vivaci-field="problems-tagline"]'), "Surgery");
          setText(root.querySelector('[data-vivaci-field="problems-heading"]'), "Plastic surgery");
          setText(root.querySelector('[data-vivaci-field="problems-intro"]'), "For those seeking more lasting improvements, we offer selective surgical procedures — with a focus on safety, precision and natural-looking results.");
          setText(root.querySelector('[data-vivaci-field="problems-cta"] > div'), "View all procedures");
        }
      }
      apply(data, root);
    }).catch(function (err) { console.warn("[vivaci] Homepage carousel:", err); });
  }

  function boot() {
    return Promise.all([
      hydrate(document.getElementById("vivaci-home-problems"), DATA_URL, false),
      hydrate(document.getElementById("vivaci-home-surgery"), "/content/behandlingar/listing.json", true),
    ]);
  }

  window.__vivaciHomeProblemsReady = new Promise(function (resolve) {
    function start() {
      if (window.vivaciOnLocaleContentReady) {
        window.vivaciOnLocaleContentReady(boot).then(resolve);
      } else {
        boot().then(resolve);
      }
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  });
})();
