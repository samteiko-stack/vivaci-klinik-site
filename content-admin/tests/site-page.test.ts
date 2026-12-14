import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  applyHtmlReplacements,
  treatmentPageRequest,
  injectJsonBootstrap,
  injectSiteBootstrap,
  injectTreatmentBootstrap,
} from "../lib/site-page.ts";

test("embeds treatment content before the page scripts run", () => {
  const html = injectTreatmentBootstrap("<html><head></head><body></body></html>", {
    title: "Dermal Fillers",
    intro: "safe </script><script>alert(1)</script>",
  });
  assert.match(html, /window\.__vivaciTreatmentBootstrap=/);
  assert.match(html, /Dermal Fillers/);
  assert.doesNotMatch(html, /<\/script><script>alert/);
  assert.ok(html.indexOf("__vivaciTreatmentBootstrap") < html.indexOf("</head>"));
});

test("renders translated shell labels in the initial HTML", () => {
  const html = applyHtmlReplacements(
    "<nav><div>Plastikkirurgi</div><div>Hud</div></nav>",
    [["Plastikkirurgi", "Plastic surgery"], ["Hud", "Skin"]]
  );
  assert.equal(html, "<nav><div>Plastic surgery</div><div>Skin</div></nav>");
});

test("translates whitespace-wrapped text and attributes without touching scripts", () => {
  const html = applyHtmlReplacements(
    '<div>  Utbildning  </div><input placeholder="Sök"><script>"Utbildning"</script>',
    [["Utbildning", "Education"], ["Sök", "Search"]]
  );
  assert.equal(
    html,
    '<div>  Education  </div><input placeholder="Search"><script>"Utbildning"</script>'
  );
});

test("embeds page data as inert JSON before deferred hydrators run", () => {
  const html = injectJsonBootstrap("<html><head></head></html>", "vivaci-blog-data", {
    title: "News </script><script>alert(1)</script>",
  });
  assert.match(html, /id="vivaci-blog-data"/);
  assert.doesNotMatch(html, /<\/script><script>alert/);
});

test("embeds the site bootstrap as inert JSON", () => {
  const html = injectSiteBootstrap("<html><head></head></html>", {
    locale: "en",
    catalog: {},
    replacements: [],
    content: {},
  });
  assert.match(html, /id="vivaci-site-bootstrap" type="application\/json"/);
  assert.doesNotMatch(html, /window\.__vivaciSiteBootstrap=/);
});

test("keeps a smooth navigation fallback for browsers without document transitions", () => {
  const script = readFileSync(
    new URL("../../reference/webflow-export/js/vivaci-page-transition.js", import.meta.url),
    "utf8"
  );
  assert.match(script, /"onpageswap" in window && "onpagereveal" in window/);
  assert.match(script, /e\.preventDefault\(\)/);
  assert.match(script, /vivaci-page-leaving/);
  assert.match(script, /window\.location\.assign\(destination\)/);
});


test("treatment routes resolve original pretty URLs as well as direct API queries",()=>{
  assert.deepEqual(treatmentPageRequest(new URL("http://localhost:4000/behandlingar/hydrafacial")),{category:"behandlingar",slug:"hydrafacial",locale:"sv"});
  assert.deepEqual(treatmentPageRequest(new URL("http://localhost:4000/en/problem/acne?locale=sv")),{category:"problem",slug:"acne",locale:"en"});
  assert.deepEqual(treatmentPageRequest(new URL("http://localhost:4000/api/site-page?category=plastikkirurgi&slug=liposuction&locale=en")),{category:"plastikkirurgi",slug:"liposuction",locale:"en"});
  for(const path of ["/api/site-page?category=unknown&slug=test","/behandlingar/../private","/api/site-page?category=problem&slug=../secret"]) assert.equal(treatmentPageRequest(new URL("http://localhost:4000"+path)),null);
});
