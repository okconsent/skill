# Ghost

Detected by `<meta name="generator" content="Ghost …">` in the served page, or
by a Ghost theme (`package.json` with an `engines.ghost` entry, `default.hbs`).
There is no Ghost integration. The code goes into Ghost's Code
Injection. It is an owner step in Ghost Admin: you prepare the code and the
exact place, the owner pastes it.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Owner: Ghost Admin > **Settings** > **Advanced** > **Code injection** (button
**Open**) > tab **Site header** > paste the code > **Save**. (Checked on a
local Ghost 6.72; the two Ghost pages below name the place differently.)

```html
<script src="https://…/s/<site-id>.js"></script>
```

Ghost's documentation:

- [Use code injection in Ghost](https://ghost.org/tutorials/use-code-injection-in-ghost/)
  — "Site Header code is injected into the `<head>` tag" and "Both are added
  after other styles and scripts used by your theme."
- [Adding styles with code injection](https://ghost.org/help/code-injection-styles/)
  — "Code added within the Site Header will be output within the `<head>
  </head>` of your site" and appears on every page.

Ghost's two pages name the place differently ("Settings → Advanced → Code
Injection" and "Settings → Code Injection"); the entry is called Code injection
either way.

## Rules for Ghost

- **Ghost cannot put the script first.** Site Header code is added after the
  theme's own styles and scripts. A theme that prints analytics or other
  third-party scripts in `<head>` runs them before ours, and our script cannot
  block what ran before it. `check-install.mjs` will list those elements;
  **the verification scan decides.** Tell the owner, and propose a change to the
  theme only with their approval.
- Site Header, not Site Footer and not post or page injection: it must be on
  every page, in `<head>`. Ghost's tutorial advises the Site Footer for general
  JavaScript so it loads properly; this script is the exception and belongs in
  the header.
- Other code in the same Site Header box (analytics, pixels) goes **after** our
  line, or is left to the platform's blocking.
- Ghost's plan or hosting requirements for Code Injection are not stated on
  those pages; do not claim any.
- Not through Google Tag Manager. See its reference.
- Members, newsletter embeds and third-party widgets (YouTube, Maps) are held
  only where the site's configuration has their service; Ghost does nothing for
  them. Review them in the scan, which proposes the services it saw.

## Other cookie banners

Banners in Ghost are Code Injection entries (site or per post/page), theme
files (`default.hbs`, partials) or an integration. Look in Code Injection (header
and footer) and, for a self-hosted theme in a repository, the `.hbs` files.
Remove them after our script is live, **with the owner's approval**.

## Verify

After the owner saved: `check-install.mjs https://<host>/ --site <id>`, then
`verify-report.mjs --site <id> --url https://<host>/`. A local Ghost
(`http://localhost:2368`) cannot be checked: scans reach only public addresses.
