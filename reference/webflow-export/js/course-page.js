/**
 * Hydrates course-page.html from embedded JSON or /content/utbildning/{slug}.json
 */
(function () {
  function signalCourseReady() {
    document.dispatchEvent(new CustomEvent("vivaci:course-page-ready"));
  }

  if (!window.__vivaciServerRendering && (document.documentElement.hasAttribute("data-vivaci-rendered") || document.documentElement.getAttribute("data-vivaci-course-hydrated"))) {
    signalCourseReady();
    return;
  }
  var routePath =
    window.VivaciLocaleRouting && window.VivaciLocaleRouting.stripLocalePrefix
      ? window.VivaciLocaleRouting.stripLocalePrefix(window.location.pathname)
      : window.location.pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  var match = routePath.match(/^\/utbildning\/([^/]+)\/?$/);
  if (!match) return;

  var slug = match[1];
  var url = "/content/utbildning/" + slug + ".json";

  function $(sel, ctx) {
    return (ctx || document).querySelector(sel);
  }

  function setText(el, text) {
    if (!el || text == null) return;
    el.textContent = text;
  }

  function setMeta(name, content) {
    if (!content) return;
    var el = document.querySelector('meta[name="' + name + '"]');
    if (el) el.setAttribute("content", content);
    var og = document.querySelector('meta[property="og:' + name + '"]');
    if (og) og.setAttribute("content", content);
  }

  function cloneFromTemplate(parent, selector, eachFn) {
    var template = parent.querySelector(selector);
    if (!template) return;
    var html = template.outerHTML;
    parent.innerHTML = "";
    eachFn(function () {
      var wrap = document.createElement("div");
      wrap.innerHTML = html;
      return wrap.firstElementChild;
    }, parent);
  }

  function fillDates(listEl, dates) {
    if (!listEl || !dates || !dates.length) return;
    cloneFromTemplate(listEl, ".career21_item", function (mk) {
      dates.forEach(function (d) {
        var node = mk();
        setText(
          node.querySelector(".career21_title-wrapper .heading-style-h6"),
          d.label || ""
        );
        var details = node.querySelectorAll(".career21_job-detail div:last-child");
        if (details[0]) setText(details[0], d.time || "");
        if (details[1]) setText(details[1], d.seats || "");
        var btn = node.querySelector(".button-group a");
        if (btn) {
          btn.className = "is-vivaci-enroll-trigger";
          btn.setAttribute("href", location.pathname + "#kursanmalan");
          btn.setAttribute("data-course-seats", d.seats || "");
          btn.setAttribute("data-vivaci-course-enroll", "");
          if (d.label) btn.setAttribute("data-course-date", d.label);
          if (d.time) btn.setAttribute("data-course-time", d.time);
        }
        listEl.appendChild(node);
      });
    });
  }

  function fillInstructors(grid, items) {
    if (!grid || !items || !items.length) return;
    cloneFromTemplate(grid, ".team8_item", function (mk) {
      items.forEach(function (person, i) {
        var node = mk();
        if (i % 2 === 1) node.classList.add("is-down");
        else node.classList.remove("is-down");
        var img = node.querySelector(".team8_image");
        if (img && person.image) {
          img.src = person.image;
          img.alt = person.name || "";
          img.removeAttribute("srcset");
          img.removeAttribute("sizes");
        }
        setText(
          node.querySelector(".team8_title-wrapper .text-size-regular"),
          person.name || ""
        );
        setText(
          node.querySelector(".team8_title-wrapper .text-size-small"),
          person.role || ""
        );
        grid.appendChild(node);
      });
    });
  }

  function fillFaqs(listEl, faqs) {
    if (!listEl || !faqs || !faqs.length) return;
    var template = listEl.querySelector(".faq3_accordion");
    if (!template) return;
    var html = template.outerHTML;
    var parent = template.parentElement;
    parent.innerHTML = "";
    faqs.forEach(function (faq) {
      var wrap = document.createElement("div");
      wrap.innerHTML = html;
      var node = wrap.firstElementChild;
      var q = node.querySelector(".faq3_question .heading-style-h6");
      var a = node.querySelector(".faq3_answer p");
      if (q) setText(q, faq.question);
      if (a) setText(a, faq.answer);
      parent.appendChild(node);
    });
  }

  function applyData(data) {
    if (!data) return;

    document.documentElement.setAttribute("data-vivaci-course-loaded", slug);

    if (data.title) {
      document.title = data.title + " — Vivaci Klinik";
      setMeta("description", data.metaDescription || (data.hero && data.hero.intro));
      setMeta("title", data.title + " — Vivaci Klinik");
    }

    var hero = data.hero || {};
    setText($('[data-vivaci-field="hero-title"]'), hero.title || data.title);
    setText($('[data-vivaci-field="hero-intro"]'), hero.intro || "");
    setText($('[data-vivaci-field="hero-audience"]'), hero.audience || "");

    var heroImg = $("[data-vivaci-hero-image]");
    if (heroImg && hero.image) {
      heroImg.src = hero.image;
      heroImg.alt = hero.title || data.title || "Utbildning";
      heroImg.removeAttribute("srcset");
      heroImg.removeAttribute("sizes");
    }

    var ctaPrimary = $('[data-vivaci-field="hero-cta-primary"]');
    if (ctaPrimary) {
      ctaPrimary.classList.add("is-vivaci-enroll-trigger");
      ctaPrimary.setAttribute("href", "#vivaci-course-dates");
      ctaPrimary.removeAttribute("data-vivaci-course-enroll");
      ctaPrimary.setAttribute("data-vivaci-course-scroll-dates", "");
      var ctaLabel = ctaPrimary.querySelector("div");
      var primaryLabel =
        (hero.ctaPrimary && hero.ctaPrimary.label) || "Se tillgängliga datum";
      if (ctaLabel) setText(ctaLabel, primaryLabel);
    }

    var datesList = $('[data-vivaci-field="dates-list"]');
    if (datesList && !datesList.id) datesList.id = "vivaci-course-dates";

    var summary = data.summary || {};
    setText($('[data-vivaci-field="summary-intro"]'), summary.intro || "");
    setText($('[data-vivaci-field="fee-amount"]'), summary.fee || "");
    setText($('[data-vivaci-field="fee-suffix"]'), summary.feeNote || "");
    setText($('[data-vivaci-field="course-level"]'), summary.level || "");
    setText($('[data-vivaci-field="course-duration"]'), summary.duration || "");
    setText($('[data-vivaci-field="course-location"]'), summary.location || "");

    fillDates($('[data-vivaci-field="dates-list"]'), data.dates);

    var aboutBody = $('[data-vivaci-field="about-body"]');
    if (aboutBody && data.about && data.about.html) {
      aboutBody.innerHTML = data.about.html;
    }

    var instructors = data.instructors;
    var instrSec = $('[data-vivaci-section="instructors"]');
    if (instrSec) {
      var showInstr =
        !!(instructors && instructors.enabled !== false && instructors.items && instructors.items.length);
      instrSec.hidden = !showInstr;
      if (showInstr) {
        setText(
          $('[data-vivaci-field="instructors-heading"]', instrSec),
          instructors.heading || "Instruktörer"
        );
        setText($('[data-vivaci-field="instructors-intro"]', instrSec), instructors.intro || "");
        fillInstructors($(".team8_list", instrSec), instructors.items);
      }
    }

    var faq = data.faq;
    var faqSec = $('[data-vivaci-section="faq"]');
    if (faqSec) {
      var showFaq = !!(faq && faq.enabled !== false && faq.items && faq.items.length);
      faqSec.hidden = !showFaq;
      if (showFaq) {
        setText(
          $('[data-vivaci-field="faq-intro"]', faqSec),
          faq.intro || "Svar på vanliga frågor om kursen och anmälan."
        );
        var faqAside = $(".faq3_content-left", faqSec);
        if (faqAside) {
          var faqBtn = faqAside.querySelector(".button-group");
          if (faqBtn) faqBtn.remove();
        }
        var faqList = $(".faq3_list", faqSec);
        fillFaqs(faqList, faq.items);
        if (window.VivaciFaqAccordion && faqList) {
          window.VivaciFaqAccordion.refresh(faqList);
        }
      }
    }

    var bottomSec = $('[data-vivaci-section="course-bottom-cta"]');
    if (bottomSec) {
      var currentHeading = $('[data-vivaci-field="course-bottom-heading"]', bottomSec);
      var currentBody = $('[data-vivaci-field="course-bottom-body"]', bottomSec);
      var currentLink = $('[data-vivaci-field="course-bottom-link"]', bottomSec);
      var currentLinkLabel = currentLink && currentLink.querySelector("div");
      var currentContact = $('[data-vivaci-field="course-bottom-contact"]', bottomSec);
      var bottom = data.bottomCta || {
        heading: currentHeading && currentHeading.textContent,
        body: currentBody && currentBody.textContent,
        label: currentLinkLabel && currentLinkLabel.textContent,
        contactLabel: currentContact && currentContact.textContent,
        contactHref: currentContact && currentContact.getAttribute("href"),
      };
      setText($('[data-vivaci-field="course-bottom-heading"]', bottomSec), bottom.heading || "");
      setText($('[data-vivaci-field="course-bottom-body"]', bottomSec), bottom.body || "");
      var bottomLink = $('[data-vivaci-field="course-bottom-link"]', bottomSec);
      if (bottomLink) {
        bottomLink.classList.add("is-vivaci-enroll-trigger");
        bottomLink.setAttribute("href", "#vivaci-course-dates");
        bottomLink.removeAttribute("data-vivaci-course-enroll");
        bottomLink.setAttribute("data-vivaci-course-scroll-dates", "");
        var bottomLabel = bottomLink.querySelector("div");
        if (bottomLabel) setText(bottomLabel, bottom.label || "Se tillgängliga datum");
      }
      var bottomContact = $('[data-vivaci-field="course-bottom-contact"]', bottomSec);
      if (bottomContact) {
        bottomContact.setAttribute("href", bottom.contactHref || "/kontakt");
        setText(bottomContact, bottom.contactLabel || "Frågor om behörighet? Kontakta oss");
      }
    }
  }

  function readEmbedded() {
    var el = document.getElementById("vivaci-course-data");
    if (!el || !el.textContent) return null;
    try {
      return JSON.parse(el.textContent);
    } catch (e) {
      console.warn("[vivaci-course-page] embedded JSON invalid", e);
      return null;
    }
  }

  var embedded = readEmbedded();
  if (embedded) {
    applyData(embedded);
    signalCourseReady();
    return;
  }

  function loadCourse() {
    var req = window.vivaciFetchJson
      ? window.vivaciFetchJson(url)
      : fetch(url).then(function (res) {
          if (!res.ok) throw new Error(String(res.status));
          return res.json();
        });
    req
      .then(function (data) {
        applyData(data);
        signalCourseReady();
      })
      .catch(function (err) {
        console.warn("[vivaci-course-page]", url, err);
        signalCourseReady();
      });
  }

  if (window.vivaciOnLocaleContentReady) {
    window.vivaciOnLocaleContentReady(loadCourse);
  } else {
    loadCourse();
  }
})();
