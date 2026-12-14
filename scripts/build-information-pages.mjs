import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { informationPageIds, renderInformationPage } from '../content-admin/lib/information-pages.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = async name => JSON.parse(await readFile(path.join(root,'content',name),'utf8'));
const shell = await readFile(path.join(root,'reference/webflow-export/om-oss.html'),'utf8');
const pages = await load('site-pages.json');
const treatmentIndex = await load('treatment-pages/index.json');
const treatments = await Promise.all(treatmentIndex.paths.map(name => load(name.replace(/^content\//,''))));
const sources = { treatments, faq: await load('from-production/home-faq.json'), reviews: await load('patient-reviews.json'), gallery: await load('from-production/before-after-gallery.json') };
for (const id of informationPageIds) {
  await writeFile(path.join(root,'reference/webflow-export',`${id}.html`), renderInformationPage(shell,id,pages[id],sources));
}
console.log(`Built ${informationPageIds.length} Vivaci information pages`);
