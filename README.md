# FreeBatchPro

A mobile-first learning directory that organizes links and publicly listed batch-catalogue information across study platforms.

Live site: https://freebatchpro.pages.dev/

## Project structure

- `index.html`, `style.css`, `data.js`, `app.js` — homepage, platform cards, search, filters, saved platforms and study tools.
- `pw/` — Physics Wallah batch catalogue.
- `nt/` — Next Toppers batch catalogue.
- `missionjeet/` — Mission Jeet batch catalogue.
- Other platform folders — dedicated landing/catalogue routes.
- `logos/` — platform and brand artwork.
- `robots.txt`, `sitemap.xml` — crawler discovery.

## Deployment

The repository is deployed as a static site on Cloudflare Pages from the `main` branch. Commits pushed to `main` are picked up by the connected Pages deployment.

## Catalogue behaviour

The PW, Next Toppers and Mission Jeet pages read their local `batches.json` files. They provide search, sorting and catalogue previews. Provider sign-in, enrollment, payment and protected course lessons remain on the respective provider websites. A catalogue entry is not a claim of access to paid content.

## Credential safety

Do not commit API keys, bearer tokens, JWTs, HMAC signing secrets, session cookies or private access credentials to this public repository or browser JavaScript. Credentials that are exposed in a ZIP or source file should be rotated by the service owner. If an authorized backend integration is added later, store its credentials as Cloudflare Pages Function secrets and access them only server-side.

## Editing

- Update platform names, categories, logos and route destinations in `data.js`.
- Update homepage layout and styling in `index.html` and `style.css`.
- Keep provider credentials out of `data.js` and `app.js`.
- Keep catalogue data in the corresponding route's `batches.json` file, using only data that is permitted to be redistributed.
