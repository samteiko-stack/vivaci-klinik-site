/**
 * Wire homepage editorial cards to /nyheter/{slug} from index.json
 */
(function () {
  if (document.documentElement.hasAttribute("data-vivaci-rendered") && !window.__vivaciServerRendering) { window.__vivaciHomeBlogReady = Promise.resolve(); return; }

  "use strict";

  var INDEX_URL = "/content/nyheter/index.json";

  function hydrate() {
    var section = document.querySelector("#vivaci-home-blog .home-journal-grid");
    if (!section) {
      return Promise.resolve();
    }

    var req = window.vivaciFetchJson
      ? window.vivaciFetchJson(INDEX_URL)
      : fetch(INDEX_URL).then(function (res) {
          return res.ok ? res.json() : Promise.reject();
        });

    return req
      .then(function (data) {
        var posts = (data && data.posts) || [];
        if (!posts.length) {
          return;
        }
        var slides = section.querySelectorAll(".blog34_item");
        slides.forEach(function (item, i) {
          var post = posts[i];
          if (!post) {
            return;
          }
          var link = item.querySelector(".blog34_item-link");
          if (link) {
            link.href = post.path || "/nyheter/" + post.slug;
          }
          var img = item.querySelector(".blog34_image");
          if (img && post.heroImage) {
            img.src = post.heroImage;
            img.alt = post.title || "";
            img.removeAttribute("srcset");
            img.removeAttribute("sizes");
          }
          var cat = item.querySelector(".tag span");
          if (cat) {
            cat.textContent = post.category || "Nyheter";
          }
          var read = item.querySelector(".blog34_meta-wrapper .text-size-small");
          if (read) {
            read.textContent = post.readTime || "";
          }
          var excerpt = item.querySelector(".home-journal-excerpt");
          if (excerpt) excerpt.textContent = post.excerpt || "";
          var title = item.querySelector(".heading-style-h5");
          if (title) {
            title.textContent = post.title || "";
          }
        });
      })
      .catch(function () {
        /* keep placeholder cards */
      });
  }

  function boot() {
    return hydrate();
  }

  window.__vivaciHomeBlogReady = new Promise(function (resolve) {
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
