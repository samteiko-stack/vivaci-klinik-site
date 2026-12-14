import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parseHTML } from "linkedom";
import { prpCampaign, validateCampaign } from "../lib/campaign.ts";
import { renderCampaign } from "../lib/campaign-html.ts";

test("the PRP campaign is a preview-only draft until its offer is confirmed", () => {
  assert.equal(prpCampaign.published, false);
  assert.throws(() => validateCampaign({...prpCampaign,published:true},true), /Bekräfta/);
  assert.doesNotThrow(() => validateCampaign({...prpCampaign,published:true,offerConfirmed:true},true));
});
test("campaign validation blocks unsafe URLs and malformed repeatable content", () => {
  for (const bookingUrl of ["javascript:alert(1)", "//evil.test", "http://unsafe.test", "/\\evil.test"]) {
    assert.throws(() => validateCampaign({...prpCampaign,bookingUrl}));
  }
  assert.throws(() => validateCampaign({...prpCampaign,faqs:[{question:5,answer:"text"}]}));
  assert.throws(() => validateCampaign({...prpCampaign,published:true,offerConfirmed:true,expiresAt:"2000-01-01"},true));
});
test("campaign rendering escapes editor content and links to real booking", () => {
  const html = renderCampaign({...prpCampaign,heading:'<script>alert("x")</script>'});
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('https://www.bokadirekt.se/places/vivaci-klinik-51774'));
  assert.ok(html.includes('Anahita'));
  assert.ok(!/<blockquote\b/.test(renderCampaign({...prpCampaign,reviews:[]})));
  assert.ok(!html.includes('FÖRE &amp; EFTER'));
  assert.ok(!renderCampaign(prpCampaign,{preview:true}).includes('campaign-preview-note'));
});

test("the design-preview form never appears on public or production previews", () => {
  assert.ok(!renderCampaign(prpCampaign).includes('data-campaign-form'));
  assert.ok(!renderCampaign(prpCampaign,{preview:true}).includes('data-campaign-form'));
  const local = renderCampaign(prpCampaign,{preview:true,localPreview:true});
  assert.ok(local.includes('data-campaign-form'));
  assert.ok(!local.includes('Uppgifter skickas inte'));
  assert.ok(!local.includes('förhandsgranskning'));
  assert.ok(local.includes('data-booking-url="https://www.bokadirekt.se/places/vivaci-klinik-51774"'));
  assert.ok(local.includes('type="submit" disabled'));
  assert.ok(!local.includes('name="email"'));
});

test("campaign areas are validated and escaped before being used by the selector", () => {
  assert.throws(() => validateCampaign({...prpCampaign,areas:[{title:'Area',text:4}]}));
  assert.throws(() => validateCampaign({...prpCampaign,areas:Array(13).fill({title:'Area',text:''})}));
  const html = renderCampaign({...prpCampaign,areas:[{title:'"><script>alert(1)</script>',text:'" onclick="alert(1)'}]});
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes(' onclick="'));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.doesNotThrow(() => renderCampaign({...prpCampaign,areas:[]}));
});

test("campaigns reuse the site hero with the booking column before the main content", () => {
  const html = renderCampaign(prpCampaign);
  assert.ok(html.includes('/css/vivaci-dev.webflow.css'));
  assert.ok(html.includes('/css/vivaci.css'));
  assert.ok(html.includes('class="page-shell"'));
  assert.ok(html.includes('class="header50_background-image-wrapper"'));
  assert.ok(html.indexOf('data-vivaci-section="hero"') < html.indexOf('class="page-shell"'));
  assert.ok(html.indexOf('id="bokning"') < html.indexOf('class="page-content"'));
  assert.ok(html.indexOf('id="konsultation"') < html.indexOf('id="sa-fungerar-det"'));
  assert.ok(html.indexOf('id="sa-fungerar-det"') < html.indexOf('id="omdomen"'));
  assert.ok(html.indexOf('id="kliniken"') < html.indexOf('id="faq"'));
});

test("the booking handoff preserves the destination and never reads contact fields", () => {
  const destination = 'https://booking.example.test/?service=prp&clinic=solna';
  const submitButton = {disabled:true};
  let submit: ((event: {preventDefault: () => void}) => void) | undefined;
  let navigated = '', prevented = false;
  const form = {
    dataset: {bookingUrl:destination},
    addEventListener(type: string, handler: typeof submit) { if(type === 'submit') submit = handler; },
    querySelector(selector: string) { assert.equal(selector,'[type="submit"]'); return submitButton; },
  };
  runInNewContext(readFileSync(new URL('../../reference/webflow-export/js/vivaci-campaign.js',import.meta.url),'utf8'), {
    document: {querySelectorAll:()=>[],getElementById:()=>null,querySelector:()=>form},
    window: {location:{assign(url:string) { navigated = url; }}},
  });
  assert.equal(submitButton.disabled,false);
  assert.ok(submit);
  submit({preventDefault() { prevented = true; }});
  assert.equal(prevented,true);
  assert.equal(navigated,destination);
});


test("campaigns reuse the canonical CTA and the existing form panel with aligned section containers", () => {
  const canonical = parseHTML('<html><body>'+readFileSync(new URL('../../reference/webflow-export/partials/vivaci-bottom-cta.html',import.meta.url),'utf8')+'</body></html>').document.querySelector('header')!;
  for (const english of [false,true]) {
    const {document} = parseHTML(renderCampaign(prpCampaign,{preview:true,localPreview:true,english}));
    const cta = document.getElementById('kampanj')!;
    assert.ok(cta.querySelector('.header6_content'));
    assert.equal(cta.querySelector('img')?.getAttribute('src'),canonical.querySelector('img')?.getAttribute('src'));
    assert.equal(cta.querySelector('a')?.className,canonical.querySelector('a')?.className);
    assert.equal(cta.querySelector('a')?.getAttribute('href'),'#bokning');
    assert.equal(cta.querySelector('h2')?.textContent,english?'Book your free consultation':'Boka din kostnadsfria konsultation');
    assert.equal(document.querySelectorAll('.campaign-cta').length,0);
    assert.ok(document.querySelector('#bokning .layout364_card-content.vivaci-contact-form-panel'));
    assert.ok(document.querySelector('#bokning form.contact6_form.is-vivaci-form-tight'));
    assert.equal(document.querySelectorAll('.campaign-booking-header').length,0);
    for (const id of ['sa-fungerar-det','omdomen','faq']) {
      const section = document.getElementById(id)!;
      assert.ok(section.querySelector('.padding-global > .container-large > .padding-section-medium'),id);
    }
    assert.ok(document.querySelector('#faq .faq3_content'));
    assert.equal(document.querySelectorAll('#omdomen .campaign-review').length,prpCampaign.reviews.length);
  }
});


test("campaign headings use the main site's hero, overview, card and FAQ type variants", () => {
  const {document} = parseHTML(renderCampaign(prpCampaign));
  assert.ok(document.querySelector('.campaign-hero h1.heading-style-h2'));
  assert.ok(document.querySelector('#erbjudande h2.heading-style-h4'));
  assert.ok(document.querySelector('#behandlingen h2.heading-style-h5'));
  assert.equal(document.querySelectorAll('#sa-fungerar-det .layout59_item h3.heading-style-h5').length,prpCampaign.steps.length);
  assert.ok(document.querySelector('#faq h2.heading-style-h2'));
  assert.ok(document.querySelector('#faq summary .heading-style-h5'));
  assert.equal(document.querySelectorAll('#omdomen .layout59_item').length,0);
});
