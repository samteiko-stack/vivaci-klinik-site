# Campaign pages

Open `/admin/kampanjer`. The PRP starter is an unpublished draft based on the clinic's previous PRP campaign. Campaign administration uses the existing authenticated admin shell and shadcn components.

## Workflow

1. Choose the PRP starter, create a named draft, or duplicate an existing campaign.
2. Edit the offer, booking link, hero, explanation, treatment-guide areas, benefits, steps and FAQs. Images use the existing upload and media-library picker. Treatment areas appear as expandable rows alongside the illustrated scalp. The numbered points, rows and preview form stay in sync.
3. Optionally add approved before/after images and reviews. Empty optional sections are omitted from the public page.
4. Save, then open the saved preview. Draft previews require an admin session.
5. Confirm the offer's price, content and conditions, turn on publishing and save. Turning publishing off and saving removes public access. An optional expiry date is enforced in Stockholm time.

Public links are `/kampanjer/{id}`. IDs are generated automatically; editors do not enter slugs. The Swedish PRP starter is `/kampanjer/prp`. English versions use `?lang=en` and are generated through the existing DeepL integration after saving. Outdated or missing English versions return 503 with a retry header rather than displaying stale offers.

## Storage and safety

Campaigns live in the existing Neon `content_documents` table with kind `campaigns`. Local development without a database uses the content directory. Production writes fail closed without durable database storage. Saves use revisions; Neon updates check the revision atomically. Draft and preview responses are not cached. Public HTML is rendered on the server and escapes editor content. Campaigns are excluded from search indexing by default.

The PRP starter carries the previous campaign's 7,995 SEK package as editable draft content. Its current validity has not been verified. No countdown, limited-place claim, ratings or before/after images are invented. The three named patient quotes (Anahita, Claudia and Alexandra), PRP treatment photo, consultation photo and reception photo come from the clinic's own previous PRP page, https://klinik.vivaci.se/prp8. These are editable in the admin; no competitor testimonials or photography are used for them.

The composition follows the client's latest reference, Vivaci's `/problem/broken-capillaries` page: the existing `header50` photo hero, then the site's `page-shell` with a booking form on the left and campaign content on the right. The form reuses `/kontakt`'s `vivaci-contact-form-panel`, `contact6_form`, field labels, controls and submit button in a single column. Journey steps reuse the treatment page’s `vivaci-trust__card` pattern. The left form stays visible on tall desktop screens and returns to normal document flow on short or narrow screens. The hero presents the package and price together. Booking and treatment details share the opening columns. Consultation, steps, patient quotes and clinic information use the full width below. Directions sit beside the clinic contact details. DM Sans, colours, controls and radii come from the existing Vivaci marketing stylesheets. Campaign layout rules are scoped in `vivaci-campaign.css`.

## Booking boundary

Buttons use the configured HTTPS booking destination, initially the clinic's real Bokadirekt page. Authenticated local development previews show the form design using the existing contact-page components. It validates fields in the browser, then opens the configured booking destination without sending or storing contact details. It never claims to create a booking. Preview badges and developer messages are omitted from the customer-facing design. Public pages and production previews retain a working link to Bokadirekt instead of the form. Ashraf's requested embedded booking creation still requires an approved Bokadirekt booking API or supported provider integration. Do not enter clinic account passwords into campaign fields or browser code.

## Verification

`npm run lint`, `npm test` and `npm run build` in `content-admin`. Campaign tests cover publication validation, unsafe URLs and HTML escaping. Local HTTP workflow checks also covered authentication, draft isolation, creation, publish/unpublish, duplication, stale revisions and English translation gating using isolated temporary storage.
