/**
 * Client hydrate for /nyheter/{slug} when served from blog-page.html template.
 */
(function () {
  "use strict";

  var path =
    window.VivaciLocaleRouting && window.VivaciLocaleRouting.stripLocalePrefix
      ? window.VivaciLocaleRouting.stripLocalePrefix(window.location.pathname)
      : window.location.pathname.replace(/^\/en(?=\/|$)/, "");
  path = path.replace(/\/$/, "");
  var match = path.match(/^\/nyheter\/([^/]+)$/);
  if (!match) {
    return;
  }
  var slug = decodeURIComponent(match[1]);

  // Google Material Icons (Apache-2.0): src/content/link and src/social/share.
  var isEnglish = /^\/en(?=\/|$)/.test(window.location.pathname);
  var materialLink = "<svg aria-hidden=\"true\" focusable=\"false\" fill=\"currentColor\" xmlns=\"http://www.w3.org/2000/svg\" height=\"24\" viewBox=\"0 0 24 24\" width=\"24\"><path d=\"M0 0h24v24H0V0z\" fill=\"none\"/><path d=\"M17 7h-4v2h4c1.65 0 3 1.35 3 3s-1.35 3-3 3h-4v2h4c2.76 0 5-2.24 5-5s-2.24-5-5-5zm-6 8H7c-1.65 0-3-1.35-3-3s1.35-3 3-3h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-2zm-3-4h8v2H8z\"/></svg>";
  var materialShare = "<svg aria-hidden=\"true\" focusable=\"false\" fill=\"currentColor\" xmlns=\"http://www.w3.org/2000/svg\" height=\"24\" viewBox=\"0 0 24 24\" width=\"24\"><path d=\"M0 0h24v24H0V0z\" fill=\"none\"/><path d=\"M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92c0-1.61-1.31-2.92-2.92-2.92zM18 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM6 13c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm12 7.02c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z\"/></svg>";


  var boundShareButtons = new WeakSet();
  initShareButtons();
  if (document.documentElement.hasAttribute("data-vivaci-rendered") && !window.__vivaciServerRendering) return;

  function loadPost() {
    var embedded = document.getElementById("vivaci-blog-data");
    if (embedded && embedded.textContent) {
      try {
        applyPost(JSON.parse(embedded.textContent), slug);
        return Promise.resolve();
      } catch (_) {
        /* fall through to the content endpoint */
      }
    }
    var postUrl = "/content/nyheter/" + encodeURIComponent(slug) + ".json";
    var req = window.vivaciFetchJson
      ? window.vivaciFetchJson(postUrl)
      : fetch(postUrl).then(function (res) {
          if (!res.ok) {
            throw new Error("post not found");
          }
          return res.json();
        });
    return req
      .then(function (data) {
        applyPost(data, slug);
      })
      .catch(function () {
        /* prebuilt HTML or 404 */
      });
  }

  if (window.vivaciOnLocaleContentReady) {
    window.vivaciOnLocaleContentReady(loadPost);
  } else {
    loadPost();
  }

  function setText(sel, text) {
    var el = document.querySelector(sel);
    if (el && text != null) {
      el.textContent = text;
    }
  }

  function setHtml(sel, html) {
    var el = document.querySelector(sel);
    if (el && html) {
      el.innerHTML = html;
    }
  }

  function applyPost(data, slug) {
    if (document.querySelector("main")) {
      document.querySelector("main").setAttribute("data-vivaci-post-slug", slug);
      document.querySelector("main").setAttribute("data-vivaci-post-hydrated", "1");
    }

    document.title = (data.title || "Nyheter") + " — Vivaci Klinik";
    setText('[data-vivaci-field="title"]', data.title);
    var deck = document.querySelector('[data-vivaci-field="excerpt"]');
    if (!deck) {
      deck = document.createElement("p");
      deck.className = "article-deck";
      deck.setAttribute("data-vivaci-field", "excerpt");
      document.querySelector('[data-vivaci-field="title"]').parentElement.insertAdjacentElement("afterend", deck);
    }
    deck.textContent = data.excerpt || "";
    deck.hidden = !data.excerpt;
    setText('[data-vivaci-field="author-name"]', data.author && data.author.name);
    setText('[data-vivaci-field="author-name-footer"]', data.author && data.author.name);
    setText('[data-vivaci-field="date"]', data.date);
    setText('[data-vivaci-field="read-time"]', data.readTime);
    setText('[data-vivaci-field="breadcrumb-category"] div', data.category);

    var roleEl = document.querySelector('[data-vivaci-field="author-role"]');
    if (roleEl && data.author) {
      var line = data.author.role || "";
      if (data.author.bio) {
        line = line ? line + ". " + data.author.bio : data.author.bio;
      }
      roleEl.textContent = line;
    }

    var hero = document.querySelector('[data-vivaci-field="hero-image"]');
    if (hero && data.heroImage) {
      hero.src = data.heroImage;
      hero.alt = data.title || "";
      hero.removeAttribute("srcset");
      hero.removeAttribute("sizes");
    }

    var authorImg = document.querySelector('[data-vivaci-field="author-image"]');
    if (authorImg && data.author && data.author.image) {
      authorImg.src = data.author.image;
      authorImg.alt = data.author.name || "";
    }

    setHtml('[data-vivaci-field="body-html"]', data.bodyHtml);

    var tagList = document.querySelector('[data-vivaci-field="tags-list"]');
    if (tagList && Array.isArray(data.tags)) {
      var sample = tagList.querySelector(".blog-post3-content_tag-item");
      if (sample) {
        tagList.innerHTML = "";
        data.tags.forEach(function (label) {
          var a = sample.cloneNode(true);
          a.href = "/nyheter";
          var div = a.querySelector("div");
          if (div) {
            div.textContent = label;
          }
          tagList.appendChild(a);
        });
      }
    }

    var desc = data.metaDescription || data.excerpt;
    if (desc) {
      var meta = document.querySelector('meta[name="description"]');
      if (meta) {
        meta.setAttribute("content", desc);
      }
    }

    initShareButtons();
  }

  function sharePageUrl() {
    return window.location.href.split("#")[0];
  }

  function sharePageTitle() {
    var h1 = document.querySelector('[data-vivaci-field="title"]');
    if (h1 && h1.textContent) {
      return h1.textContent.trim();
    }
    return document.title.replace(/\s*—\s*Vivaci Klinik\s*$/, "").trim();
  }


  function shareFeedback(button, success) {
    var wrapper = button.closest(".blog-post3-content_share-wrapper");
    wrapper.querySelector('[role="status"]').textContent = success
      ? (isEnglish ? "Link copied." : "Länken har kopierats.")
      : (isEnglish ? "Could not copy the link. Copy the address from your browser." : "Kunde inte kopiera länken. Kopiera adressen från webbläsaren.");
    button.querySelector("span").textContent = success ? (isEnglish ? "Copied" : "Kopierad") : (isEnglish ? "Copy link" : "Kopiera länk");
  }

  function fallbackCopy(text) {
    var active = document.activeElement;
    var field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(field);
    field.select();
    try {
      if (!document.execCommand("copy")) throw new Error("Copy unavailable");
    } finally {
      field.remove();
      if (active && active.focus) active.focus({preventScroll:true});
    }
  }

  function initShareButtons() {
    var topShare = document.querySelector(".blog-post3-header_share-wrapper");
    if (topShare) topShare.remove();
    var grid = document.querySelector(".blog-post3-content_share");
    if (!grid) return;
    if (!grid.querySelector('[data-vivaci-share="copy"]')) {
      grid.innerHTML = '<button type="button" class="button is-secondary is-small article-share-action" data-vivaci-share="copy">' + materialLink + '<span></span></button>' +
        ["linkedin", "x", "facebook"].map(function (platform) {
          return '<a class="button is-secondary is-small article-share-action" data-vivaci-share="' + platform + '" target="_blank" rel="noopener noreferrer">' + materialShare + '<span></span></a>';
        }).join("");
      var status = document.createElement("p");
      status.className = "article-share-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      grid.parentElement.appendChild(status);
    }
    var pageUrl = sharePageUrl();
    var encodedUrl = encodeURIComponent(pageUrl);
    var encodedTitle = encodeURIComponent(sharePageTitle());
    var urls = {
      linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + encodedUrl,
      x: "https://twitter.com/intent/tweet?url=" + encodedUrl + "&text=" + encodedTitle,
      facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodedUrl,
    };
    grid.querySelectorAll("[data-vivaci-share]").forEach(function (control) {
      var platform = control.getAttribute("data-vivaci-share");
      var label = platform === "copy" ? (isEnglish ? "Copy link" : "Kopiera länk") : {linkedin:"LinkedIn", x:"X", facebook:"Facebook"}[platform];
      control.querySelector("span").textContent = label;
      control.setAttribute("aria-label", platform === "copy" ? label : (isEnglish ? "Share on " : "Dela på ") + label);
      if (urls[platform]) control.href = urls[platform];
      if (platform !== "copy" || window.__vivaciServerRendering || boundShareButtons.has(control)) return;
      boundShareButtons.add(control);
      control.addEventListener("click", async function () {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            try { await navigator.clipboard.writeText(sharePageUrl()); }
            catch (_) { fallbackCopy(sharePageUrl()); }
          } else {
            fallbackCopy(sharePageUrl());
          }
          shareFeedback(control, true);
        } catch (_) {
          shareFeedback(control, false);
        }
      });
    });
  }
})();
