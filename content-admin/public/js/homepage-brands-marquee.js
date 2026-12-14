/**
 * Homepage Varumärken logo grid — logos from Railway production.
 */
(function () {
  if (document.documentElement.hasAttribute("data-vivaci-rendered") && !window.__vivaciServerRendering) { window.__vivaciHomeBrandsReady = Promise.resolve(); return; }

  if (window.__vivaciHomeBrandsLoaded) return;
  window.__vivaciHomeBrandsLoaded = true;

  var DATA_URL = "/content/from-production/home-brands.json";

  function setText(el, text) {
    if (el && text) el.textContent = text;
  }

  var LOGO_CLASS = "home-brand-logo";

  function fillItem(template, item) {
    var node = template.cloneNode(true);
    var img = node.querySelector("img");
    if (img) {
      img.className = LOGO_CLASS;
      img.src = item.image;
      img.alt = item.name || "";
      img.loading = "lazy";
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
    }
    return node;
  }

  function apply(data, root) {
    if (!root || !data || !Array.isArray(data.items) || !data.items.length) return;

    setText(root.querySelector('[data-vivaci-field="brands-heading"]'), data.heading);
    setText(root.querySelector('[data-vivaci-field="brands-subtitle"]'), data.subtitle);

    var track = root.querySelector(".home-brands-grid");
    if (!track) return;

    var template = track.querySelector(".home-brand");
    if (!template) return;

    track.innerHTML = "";
    data.items.forEach(function (item) {
      track.appendChild(fillItem(template, item));
    });

  }

  function hydrate() {
    var root = document.getElementById("vivaci-home-brands");
    if (!root) return Promise.resolve();

    var req = window.vivaciFetchJson
      ? window.vivaciFetchJson(DATA_URL)
      : fetch(DATA_URL).then(function (res) {
          if (!res.ok) throw new Error("home-brands.json " + res.status);
          return res.json();
        });
    return req
      .then(function (data) {
        apply(data, root);
        window.dispatchEvent(new CustomEvent("vivaci:brands-hydrated"));
      })
      .catch(function (err) {
        console.warn("[vivaci] Varumärken:", err);
      });
  }

  function boot() {
    return hydrate();
  }

  window.__vivaciHomeBrandsReady = new Promise(function (resolve) {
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
