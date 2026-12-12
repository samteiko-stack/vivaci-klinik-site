/**
 * Localized JSON fetch — use for every /content/… request.
 */
(function () {
  function siteBootstrap() {
    if (window.__vivaciSiteBootstrap) return window.__vivaciSiteBootstrap;
    var el = document.getElementById("vivaci-site-bootstrap");
    if (!el || !el.textContent) return null;
    try {
      window.__vivaciSiteBootstrap = JSON.parse(el.textContent);
      return window.__vivaciSiteBootstrap;
    } catch (_) {
      return null;
    }
  }

  function whenI18nReady() {
    if (window.VivaciI18n && window.VivaciI18n.whenReady) {
      return window.VivaciI18n.whenReady();
    }
    if (window.__vivaciI18nReady && window.__vivaciI18nReady.then) {
      return window.__vivaciI18nReady;
    }
    return new Promise(function (resolve) {
      document.addEventListener("vivaci:i18n-ready", resolve, { once: true });
    });
  }

  function fetchJson(path) {
    return whenI18nReady().then(function () {
      var bootstrap = siteBootstrap();
      if (bootstrap && bootstrap.content && bootstrap.content[path]) {
        return bootstrap.content[path];
      }
      if (window.VivaciI18n && window.VivaciI18n.fetchContent) {
        return window.VivaciI18n.fetchContent(path);
      }
      return fetch(path).then(function (res) {
        if (!res.ok) throw new Error(path + " " + res.status);
        return res.json();
      });
    });
  }

  function onLocaleContentReady(fn) {
    if (typeof fn !== "function") {
      return Promise.resolve();
    }
    var run = function () {
      return whenI18nReady().then(fn);
    };
    document.addEventListener("vivaci:locale-change", function () {
      run();
    });
    return run();
  }

  window.vivaciFetchJson = fetchJson;
  window.vivaciOnLocaleContentReady = onLocaleContentReady;
})();
