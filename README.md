# Delaro Systems homepage

This is the public Delaro Systems website. It uses the approved Delaro brand system and locked logo assets with semantic HTML, responsive CSS, a small accessible JavaScript layer, and a Vercel-compatible contact endpoint.

## Run locally

Build first so the navigation and inquiry form reflect the configured delivery state.

```sh
npm run build
python3 -m http.server 4173 -d dist
```

Then open `http://localhost:4173`.

## Routes

- `/` — homepage
- `/approach` — four stages of an engagement with scroll-linked navigation
- `/capabilities` — six capabilities with keyboard navigation and shareable links
- `/platform` — interactive, illustrative client workspace. Overview, Workflows and Impact share a seven-day or thirty-day window. Activity explains an invoice issue, and Report prints the full example month.
- `/company` — why Delaro started, human oversight and responsible AI at work
- `/onboarding` — public first-call guide, local question download and a link to the protected portal at `https://delaro-systems-platform.vercel.app/overview`. No answers or client identifiers are sent.
- `/contact` — operational inquiry form when enabled. While delivery is disabled, the site directs visitors to onboarding and clients to sign-in.
- `/terms` — public website Terms of Service
- `/privacy` — Privacy Notice and link to the privacy request form
- `/contact?topic=privacy` — privacy requests with email and message only

## Checks

```sh
npm run check
```

This runs link/structure linting, JavaScript syntax checks, mocked contact endpoint tests, preview calculations and isolation checks, and a static production build into `dist/`.

## Contact page

The folded plane in `assets/flight.js` banks when focus moves between fields. Its etched lines stay anchored to each fold as the entrance blends into a gentle glide. The animation stays still for reduced motion or Save-Data and takes off only for an HTTP 201 delivery response while in view. To preview success and failure without sending mail, intercept the contact POST in a local browser test and return a JSON response with `ok` and `message`. Check that a failed submission preserves the draft.

## Contact delivery

The contact form posts to the Vercel Function at `/api/contact`. It includes server-side validation, same-origin checks, a honeypot, minimum-completion timing, a 16 KB body limit, bounded per-instance request throttling, and Resend delivery.

Copy `.env.example` into the deployment environment and configure:

- `RESEND_API_KEY`
- `CONTACT_TO_EMAIL`
- `CONTACT_FROM_EMAIL` — must use a sender domain verified with Resend
- `CONTACT_ALLOWED_ORIGINS` — comma-separated production origins

- `CONTACT_ENABLED` defaults to false. Set it to true in the intended environment only after confirming the recipient and handling practices, then rebuild.

With delivery disabled or missing sender settings, the built contact page points clients to the portal and contains no fields. Valid submissions to the function return `503 CONTACT_NOT_CONFIGURED`. The source HTML served by a simple local file server remains a design preview. Test both modes with authorized addresses and check the inbox. A provider message ID only confirms submission.

### Production abuse protection

The in-function throttle is defense in depth; serverless instances do not share its memory. Before launch, add a Vercel Firewall rate-limit rule for `POST /api/contact` (recommended starting policy: 5 requests per IP per 15 minutes), observe it in log-only mode, review legitimate traffic, and then publish it in Vercel. Deploy this repository separately from the client platform.

## Implementation notes

- Public pages are intentionally framework-free; there is no runtime client dependency.
- Navigation, the mobile menu, active-section state, reduced motion, reduced transparency, and increased contrast preferences are supported.
- Client login links to the existing Delaro portal. The public site has no access to client data.
- See [Website legal review](LEGAL-REVIEW.md) for the scope, sources, launch checks and version change process. The static preview has no email delivery.

## Public guides

The three information pages share `assets/guide.css`. Approach uses `assets/approach.css` and `assets/approach.js` for its scroll-linked stage navigation. The expanded ribbon moves at rest until collapsed. Verify that reduced motion opens with a static compact ribbon. On Approach, scroll through each question, example and takeaway. Check that they reveal once, remain visible on the way back, and are readable without JavaScript or with reduced motion enabled. Capabilities uses `assets/guide.js`. The homepage has its own animation.

On Capabilities, `assets/capabilities.js` draws a small animated example for the active tab. Hover the selected label or canvas, use the arrow keys or press the illustration on touch screens. Move across the reporting chart to inspect the illustrative series. No client records or measured values are used. Test tab changes, scrolling the study out of view and reduced motion.

Capabilities uses link fragments so visitors can share a specific topic. Check the keyboard arrows, Home and End, the mobile capability picker, and browser history after switching topics.

The Company page draws an original fingerprint from mathematical curves in `assets/company.js`. It uses no biometric data. Check that the ridges draw in on entry, recede on scroll, pause offscreen and stay still with reduced motion. Each section reveals once. The late-order example runs horizontally on desktop and vertically on smaller screens. The link from AI and decision support opens the late-order example directly.

## Homepage motion

The 72 glass pieces in `assets/horizon.js` float independently at the top of the homepage. Native scrolling gathers them into four bands, closes the seams and restores the original ribbon and camera angle by Measure. Scrolling back releases the pieces again. The bottom navigation links to each chapter. Reduced motion, Save-Data, and missing WebGL use local WebP stills. Inter and Manrope are served locally with licenses in `assets/fonts/`.

Test both slow scrolling and fast direction changes across all four chapters. The text should settle just ahead of the glass, with no bounce. Check the chapter links, keyboard navigation, the mobile menu and reduced motion.
