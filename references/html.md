# Plain HTML and server templates

The fallback for any page whose `<head>` you can edit: static HTML, Vite
single-page apps, Remix and React Router, and templates (ERB, PHP and Blade,
Twig, Jinja, Handlebars, EJS, Liquid, Razor).

## Install

```sh
okconsent init --site <id> --json
```

Links the site, writes `.okconsent.json` and prints the line to add,
`<script src="…/s/<id>.js?src=cli"></script>` (`snippet` in the JSON).
Put it yourself as the first element of `<head>` in:

- plain HTML or templates: the one layout or partial that every page uses,
  else every `.html`, `.erb`, `.php`, `.twig`, `.jinja`, `.njk`, `.hbs`,
  `.ejs`, `.liquid` or `.cshtml` file with a `<head>`;
- Vite: the root `index.html`;
- Remix and React Router: `app/root.*`.

A page added later needs it too.

## Tags of services that need consent

A browser requests a tag written with `src` while it parses the page, before
any script can stop it. So change each `<script src>`, `<iframe>`, `<img>` and
`<link rel="stylesheet">` of a service that needs consent by hand, in the page,
template or component that writes it:

```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>
<!-- becomes -->
<script type="text/plain" data-okc-service="google-analytics-4" async data-okc-src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>
```

With `data-okc-src` the browser requests nothing, and our script puts the
address back after consent. `data-okc-service` is the service's id in the
configuration. A script also gets `type="text/plain"`; an iframe or an image
gets the two attributes; a stylesheet has its address in `data-okc-href`. A
changed tag loads only once a published version knows its service, so put the
changed pages live after publishing. Head entries written as objects
(`script: [{ src }]` in `nuxt.config`/`useHead`, `{ rel: "stylesheet", href }`
returned by Remix's `links()`) change the same way. Inline loader code needs
nothing.

## Tags that need more

Look in every page, template and component of the project, not only the files
with the script, and in head entries written as objects:

| Tag | Do |
|---|---|
| Inside `<noscript>` | It loads only with JavaScript off. Remove it if those visitors must not be tracked |
| A `preload`/`prefetch`/`preconnect` to the host | A request before consent: remove it |
| `next/script` and similar components | Render them through a consent gate ([Next.js](nextjs.md)) |
| Address built when the page renders (a template literal, a concatenation) | Change it the same way, with the built address in `data-okc-src` |
| Head entry in a TypeScript file | The types reject `type: "text/plain"`, a link without `href` or `data-okc-service`. Write it with a cast, as markup in a template, or in a JavaScript file |
| Address in a string of code (PHP `echo`, JavaScript) | Change it the same way, minding the quotes of the surrounding string |
| An `<img>` in a `<picture>` | Its `<source srcset>` may be requested instead: remove the sources or the tag |
| A synchronous script directly followed by an inline script | If the inline script uses it, change both with the same `data-okc-service` (the inline one as `type="text/plain"`); if it is unrelated first-party code, change only the script |
| Address of services that do not all need consent | Decide which holds it back |
| A pixel the configuration drops for good | Remove the tag |
| An image with `srcset` | Remove the `srcset` or the tag |
| Typed `text/plain` by another cookie banner | Change it once the other cookie banner is removed (below) |

`node scripts/site.mjs --domain <host>` prints the exact line for the
`<head>` too.

## Rules

- First in `<head>`: before analytics, fonts, stylesheets, other scripts. Only
  `<meta>`, `<title>` and `<base>` may come earlier.
- Synchronous: no `async`, `defer`, `type="module"`.
- Once per page. A layout plus a page with their own `<head>` is a bug.
- Templates: put it in the layout/partial, not in every page.
- Pages generated at build time (static site generators) need a rebuild.
- Single-page apps: the script goes in the HTML shell (`index.html`), not in a
  component.

## Other cookie banners

The scan reports another cookie banner as "Another cookie banner is
installed: …". All of the following needs the owner's approval to remove it,
and you make each change by hand:

- Remove the script and link elements that load it, its own code in the
  inline scripts of page and template files and in the site's JavaScript
  files, and the copies of its files that the site hosts, once no other file
  names them. Remove its `package.json` or `composer.json` dependency once no
  remaining code imports it. A JavaScript file that holds only the banner's
  set-up can stay empty, so the tag that loads it keeps working.
- Keep the site's own code in the same script or file: where it is mixed with
  the banner's code, change only the banner's lines.
- A link or button wired to the banner's settings the way its documentation
  says, such as `class="cky-banner-element"`, `data-cc="show-preferencesModal"`,
  `href="#reopenBanner"` or a footer link whose `onclick` is
  `UC_UI.showSecondLayer();`, gets `data-okc-open`, so a click on it opens
  OKConsent's cookie settings; drop the old call. A link whose address is
  another page (`href="/datenschutz?cmpscreen"`), a submit button or an element
  that holds a link gets `data-okc-open` only if it should open the cookie
  settings instead.
- Every other line of the site that calls the banner stops working: use
  `okconsent.open()` and `okconsent.has(...)` instead.
- A script or embed the banner held back with its own markup
  (`type="text/plain" data-cookieconsent`, `uc-src`, `data-category`, Klaro's
  `data-name` with `data-src`): never give it back its type or address, which
  would run it before consent. Write OKConsent's markup (`type="text/plain"`,
  `data-okc-service`, the address in `data-okc-src` instead of the attribute
  that holds it) or delete it.

## Verify

Put the change live, then `check-install.mjs https://<host>/ --site <id>` on the home page
and one inner page, then `verify-report.mjs --site <id> --url https://<host>/`. Scans reach only public
addresses: to try it first, put the change on a staging or preview address that
is reachable from the internet.
