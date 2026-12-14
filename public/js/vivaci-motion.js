/**
 * Shared motion presets for GSAP (and reference for CSS tokens).
 * Load before vivaci-quiz.js or other animated UI.
 */
(function (global) {
  function prefersReducedMotion() {
    return (
      global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function gsapReady() {
    return typeof global.gsap !== "undefined" && !prefersReducedMotion();
  }

  function focusDialog(dialog) {
    var doc = dialog.ownerDocument;
    var previous = doc.activeElement;
    var root = dialog;
    while (root.parentElement && root.parentElement !== doc.body) root = root.parentElement;
    var background = Array.from(doc.body.children).filter(function (element) { return element !== root; }).map(function (element) {
      var inert = element.hasAttribute("inert"); element.setAttribute("inert", ""); return [element, inert];
    });
    function keydown(event) {
      if (event.key !== "Tab") return;
      var controls = Array.from(dialog.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]')).filter(function (element) {
        return !element.closest('[hidden],[inert],[aria-hidden="true"]') && element.getClientRects().length;
      });
      var first = controls[0], last = controls[controls.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (!dialog.contains(doc.activeElement) || (event.shiftKey ? doc.activeElement === first : doc.activeElement === last)) {
        event.preventDefault(); (event.shiftKey ? last : first).focus();
      }
    }
    doc.addEventListener("keydown", keydown);
    return function () {
      doc.removeEventListener("keydown", keydown);
      background.forEach(function (item) { if (!item[1]) item[0].removeAttribute("inert"); });
      if (previous && previous.isConnected) previous.focus({preventScroll:true});
    };
  }

  global.VivaciMotion = {
    focusDialog: focusDialog,
    sectionRevealsEnabled: false,
    prefersReducedMotion: prefersReducedMotion,
    gsapReady: gsapReady,
    duration: {
      instant: 0.12,
      fast: 0.2,
      normal: 0.32,
      slow: 0.42,
      modalIn: 0.36,
      modalOut: 0.24,
      stepIn: 0.28,
      stepOut: 0.18,
    },
    ease: {
      out: "power2.out",
      in: "power2.in",
      emphasis: "power3.out",
    },
    distance: {
      sm: 12,
      md: 20,
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
