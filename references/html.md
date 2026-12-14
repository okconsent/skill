# Plain HTML and server templates

The fallback for any page whose `<head>` you can edit: static HTML, Vite
single-page apps, Remix and React Router, and templates (ERB, PHP and Blade,
Twig, Jinja, Handlebars, EJS, Liquid, Razor).

## Install

```sh
okconsent init --site <id> --json
```

Inserts `<script src="…/s/<id>.js"></script>` as the first element of `<head>`
in:

- plain HTML or templates: every `.html`, `.erb`, `.php`, `.twig`, `.jinja`,
  `.njk`, `.hbs`, `.ejs`, `.liquid`, `.cshtml` file with a `<head>`, outside
  `node_modules`, `vendor`, build output and dot directories;
- Vite: the root `index.html`;
- Remix and React Router: `app/root.*`.

Writes `.okconsent.json`. Safe to run again; a page added later gets the
script on the next run.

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

## What the CLI leaves

With a draft or published configuration (run `scan --create-draft` first),
`init` converts these tags too, in every page, template and component of the
project (not only the files it put the script into), also head entries written
as objects. `tags.notConverted` lists what it left, with a `reason`:

| Reason | Do |
|---|---|
| `noscript` | A tag inside `<noscript>` loads only with JavaScript off. Remove it if those visitors must not be tracked |
| `hint` | A `preload`/`prefetch`/`preconnect` to the host is a request before consent: remove it |
| `component` | `next/script` and similar: convert by hand (SKILL.md, "Tags `init` cannot reach") |
| `dynamic-url` | The address is built when the page renders (a template literal, a concatenation): `url` is its static start. Convert by hand |
| `typed-source` | A head entry in a TypeScript file: the types reject `type: "text/plain"`, a link without `href` or `data-okc-service`. Write it by hand with a cast, as markup in a template, or in a JavaScript file |
| `unquoted-url` | The address is unquoted or in escaped quotes in a file that is not HTML: convert by hand, mind the quotes of the surrounding string |
| `picture` | An `<img>` in a `<picture>`, whose `<source srcset>` may be requested instead: remove the sources or the tag |
| `dependent-inline` | A synchronous script directly followed by an inline script. If the inline script uses it, convert both by hand with the same `data-okc-service` (the inline one as `type="text/plain"`); if it is unrelated first-party code, convert only the script |
| `ambiguous` | The address belongs to services that do not all need consent: decide which holds it back |
| `dropped` | The configuration drops this pixel for good: remove the tag |
| `srcset` | An image with `srcset`: remove the `srcset` or the tag |
| `script-type` | Typed `text/plain` by another cookie banner, or an expression: after the other cookie banner is removed, run `init` again |

## By hand

If `init` exits `1` (`unsupported_project`, `cannot_edit`) or the markup is
generated elsewhere, put this as the first element of `<head>`, in the one
layout or partial that every page uses:

```html
<script src="https://…/s/<id>.js"></script>
```

(`node scripts/site.mjs --domain <host>` prints the exact code.)

## Rules

- First in `<head>`: before analytics, fonts, stylesheets, other scripts. Only
  `<meta>`, `<title>` and `<base>` may come earlier.
- Synchronous: no `async`, `defer`, `type="module"`.
- Once per page. A layout plus a page with their own `<head>` is a bug.
- Templates: put it in the layout/partial, not in every page. If `init` edited
  many files that all extend one layout, revert and edit the layout only.
- Pages generated at build time (static site generators) need a rebuild.
- Single-page apps: the script goes in the HTML shell (`index.html`), not in a
  component.

## Other cookie banners

Script and link elements, a cookie banner's own code in the inline scripts of
page and template files and in the site's JavaScript files (`.js`, `.mjs`,
`.cjs`), and the copies of the banner's own files that the site hosts are
automatic via `remove-tools`. So are `package.json` and `composer.json`
dependencies that no remaining code imports. A JavaScript file that holds only
the banner's set-up is emptied and stays, so the tag that loads it keeps
working. A copy of the banner's file that another file of the site names
stays, and the edits list those places. The site's own code in the same
script or file stays: where it is mixed with the banner's code, the script or
file stays unchanged and the `automatic: false` edits name the `lines` to
change by hand. A link or button wired to the banner's settings the way its
documentation says, such as `class="cky-banner-element"`,
`data-cc="show-preferencesModal"`, `href="#reopenBanner"` or a footer link
whose `onclick` is exactly `UC_UI.showSecondLayer();`, gets `data-okc-open`
automatically (`switch-control`), so a click on it opens OKConsent's cookie
settings instead of navigating. That happens only where a click does nothing
else: a link whose address is another page (`href="/datenschutz?cmpscreen"`), a
submit button, a `div` or an element that holds a link is `automatic: false`;
give it `data-okc-open` only if it should open the cookie settings instead.
Markdown pages are never edited: their controls and held-back scripts are
`automatic: false` too. Other calls into the banner from the markup are
`automatic: false`, such as
`onclick="UC_UI.showSecondLayer(); return false;"` (edits with `attribute`):
give that link `data-okc-open` instead. Every line of the site's other
scripts that calls the banner is reported the same way. Set-up code in
TypeScript files and components is `automatic: false` too. A script or embed
the banner held back with its own markup (`type="text/plain"
data-cookieconsent`, `uc-src`, `data-category`, Klaro's `data-name` with
`data-src`) is `automatic: false` as well: never give it back its type or
address, which would run it before consent. Write OKConsent's markup by hand
(`type="text/plain"`, `data-okc-service`, the address in `data-okc-src`
instead of the attribute the edit names) or delete it. All need the approval
to remove the cookie banner.

## Verify

Put the change live, then `check-install.mjs https://<host>/ --site <id>` on the home page
and one inner page, then `verify-report.mjs`. Scans reach only public
addresses: to try it first, put the change on a staging or preview address that
is reachable from the internet.
