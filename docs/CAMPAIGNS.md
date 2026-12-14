# Campaign pages

Open `/admin/kampanjer`. The PRP starter is an unpublished draft based on the clinic's previous PRP campaign. Campaign administration uses the existing authenticated admin shell and shadcn components.

## Workflow

1. Choose the PRP starter, create a named draft, or duplicate an existing campaign.
2. Edit the offer, booking link, hero, explanation, treatment-guide areas, benefits, steps and FAQs. Images use the existing upload and media-library picker. Treatment areas appear as expandable rows below the illustrated scalp. The numbered points, rows and preview form stay in sync.
3. Optionally add approved before/after images and reviews. Empty optional sections are omitted from the public page.
4. Save, then open the saved preview. Draft previews require an admin session.
5. Confirm the offer's price, content and conditions, turn on publishing and save. Turning publishing off and saving removes public access. An optional expiry date is enforced in Stockholm time.

Public links are `/kampanjer/{id}`. IDs are generated automatically; editors do not enter slugs. The Swedish PRP starter is `/kampanjer/prp`. English versions use `?lang=en` and are generated through the existing DeepL integration after saving. Outdated or missing English versions return 503 with a retry header rather than displaying stale offers.

## Storage and safety

Campaigns live in the existing Neon `content_documents` table with kind `campaigns`. Local development without a database uses the content directory. Production writes fail closed without durable database storage. Saves use revisions; Neon updates check the revision atomically. Draft and preview responses are not cached. Public HTML is rendered on the server and escapes editor content. Campaigns are excluded from search indexing by default.

The PRP starter carries the previous campaign's 7,995 SEK package as editable draft content. Its current validity has not been verified. No countdown, limited-place claim, ratings or before/after images are invented. The three named patient quotes (Anahita, Claudia and Alexandra), PRP treatment photo, consultation photo and reception photo come from the clinic's own previous PRP page, https://klinik.vivaci.se/prp8. These are editable in the admin; no competitor testimonials or photography are used for them.

The composition follows the client's latest reference, Vivaci's `/problem/broken-capillaries` page: the existing `header50` photo hero, then the site's `page-shell` with a booking form on the left and campaign content on the right. The form reuses the treatment page's `layout364_card-content` sticky card and the contact page's `contact6_form`, labels, controls and submit button in a single column. Journey steps reuse the site’s `layout59_item` cards, Lucide icons and `heading-style-h5` titles. Patient quotes use open columns instead of repeating the step-card row. The left form stays visible on tall desktop screens and returns to normal document flow on short or narrow screens. The hero presents the package and price together. Booking and treatment details share the opening columns. Consultation, steps, patient quotes and clinic information use the full width below. Directions sit beside the clinic contact details. DM Sans, colours, controls and radii come from the existing Vivaci marketing stylesheets. The shared `vivaci-typography.css` supplies the fluid root scale; hero, overview, subheading and FAQ classes match the equivalent main-site components. Contained sections share the same `container-large` alignment. The bottom booking band is rendered from `partials/vivaci-bottom-cta.html`. Campaign layout rules are scoped in `vivaci-campaign.css`.

## Booking boundary

Public booking buttons use the configured HTTPS destination. Under the admin's **Bokning** tab, choose a real Vivaci Bokadirekt service and save to enable the live calendar in authenticated campaign previews. The service catalogue includes the provider's duration and price. Select the clinic-approved consultation service explicitly, since the current PRP offer promises a free consultation while the public injection consultation costs 300 SEK.

`lib/bokadirekt.ts` reads the public Vivaci service catalogue and the same availability endpoint used by Bokadirekt's website. The server validates the service against clinic 51774, restricts the date range, normalizes available slots and returns no customer records. Catalogue responses are cached for five minutes and slots for 20 seconds. Date calculations and the weekly picker use Stockholm time, including daylight-saving changes. The picker handles loading, failures, retries, empty days and request cancellation. Contact fields remain in the page while an administrator previews the appointment review.

**Pending account access.** Creating appointments is disabled. The public booking frontend includes Turnstile verification, and the merchant's authenticated booking request, session persistence and renewal have yet to be verified. The admin includes the official Bokadirekt sign-in link. A browser login does not itself connect our server. After signing in, inspect the account's supported booking request and authentication, implement that adapter, then verify availability again immediately before submission, duplicate handling, confirmation and session expiry. Enable customer booking only after those checks pass. Credentials belong in server-side secret storage.

## Verification

`npm run lint`, `npm test` and `npm run build` in `content-admin`. Campaign tests cover publication validation, unsafe URLs and HTML escaping. Local HTTP workflow checks also covered authentication, draft isolation, creation, publish/unpublish, duplication, stale revisions and English translation gating using isolated temporary storage.
