# Jimdo

Jimdo has two products, and only one of them takes our code:

- **Jimdo Creator** takes code in the head of every page (Edit Head). Detected
  by Creator's own bundles at the root of `assets.jimstatic.com`
  (`web.js.<hash>.js`, `cookieControl.js.<hash>.js`, …) in the served page. Its
  free addresses end in `.jimdoweb.com` (newer) or `.jimdofree.com` (older).
- **Jimdo's Website Builder** takes no custom code, so it cannot use
  OKConsent. Detected by files on `static-assets.jimstatic.com`. Its free
  addresses end in `.jimdosite.com`.

`fonts.jimstatic.com` serves both products and tells neither apart. There is no
Jimdo app. On Creator the code goes into Edit Head. It is an owner step in
Jimdo: you prepare the code and the exact place, the owner pastes it.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Owner, in Jimdo Creator: open the website for editing, then its **Menu** ›
**Settings** › **Edit Head**, for the whole website, paste the code at the very
top of the field, before any code already there, and save. The settings in
Jimdo's list of the owner's websites (`cms.e.jimdo.com`) are not the ones: they
only transfer or delete the site.

```html
<script src="https://…/s/<site-id>.js"></script>
```

Jimdo's documentation:

- [How do I insert my own code?](https://help.jimdo.com/hc/en-us/articles/115005505763)
  names Creator's head code under Menu > Settings > Edit Head.
- [How do I activate the Cookies notice?](https://help.jimdo.com/hc/en-us/articles/115005510226)
  names Jimdo's own cookie notice under Settings > Privacy & Security > Use of
  Cookies.
- [Adding custom code or external widgets in Jimdo Website Builder](https://help.jimdo-dolphin.com/hc/en-us/articles/26931604070044):
  "adding custom code is not supported".
- [Which Jimdo product am I using? Creator or Website Builder](https://help.jimdo.com/hc/en-us/articles/26930493036700-Which-Jimdo-product-am-I-using-Creator-or-Website-Builder)
  tells the two products apart by their free addresses.

## Rules for Jimdo

- Jimdo's Website Builder: there is no place for our code, so OKConsent cannot
  run on the site. Tell the owner plainly, without blame: the Website Builder
  takes no code of its own. OKConsent runs on sites that take code, for example
  ones built with Jimdo Creator. Do not suggest a workaround Jimdo does not
  document.
- Edit Head, not an HTML or Widget element on one page: Edit Head is the head
  of every page.
- Jimdo does not say where in `<head>` the Edit Head code lands, or whether its
  own scripts come before it. "First in the field" is the best the platform
  may allow: **the verification scan decides.** Anything else in Edit Head
  (analytics, pixels, chat widgets) goes **after** our line.
- **Jimdo's own statistics** (`jimdo-statistics`): Jimdo puts their file,
  `at.js`, and its other scripts above Edit Head, so ours cannot come before
  them. That they load there does not fail the check; what the statistics send
  before consent or after Reject all does. Jimdo's free plan has no statistics
  to switch off. On a paid plan the owner switches them off: Menu › SEO ›
  Statistics, "Turn off Statistics"
  ([How to Activate/Deactivate Creator Statistics](https://help.jimdo.com/hc/en-us/articles/27928280640916)).
  Verify again afterwards, and do not say that the switch removes `at.js`.
- Jimdo writes a Google Tag Manager frame into every page, inside
  `<noscript>` (`https://www.googletagmanager.com/ns.html?id=GTM-…`). A browser
  loads it only with JavaScript turned off, and then our script does not run
  either, so nothing holds it. The scan and the check run with JavaScript and
  do not see it.
- On Jimdo, do not advise what the owner cannot do there: changing the page's
  HTML, or cache and optimization plugins. A tracker's own code is changed
  where it was added in Jimdo: Edit Head, or an HTML or Widget element.
- Jimdo's support does not help with custom code; do not promise it.
- Not through Google Tag Manager. See its reference.

## Other cookie banners

Jimdo Creator has its own cookie notice. The owner always turns it off, after
our script is live: Menu > Settings > Privacy & Security, section Use of
Cookies, untick the box that shows the cookie notice („Hinweis zu Cookies
anzeigen“ in Jimdo's German menus). Otherwise visitors see two banners. Jimdo's cookie script
(`cookieControl.js`) loads on every Creator site whether the notice is on or
off, so that file alone is not a second banner. Third-party banners (Cookiebot,
Usercentrics, iubenda, Termly, CookieYes) sit in Edit Head or in an HTML or
Widget element on a page. Removing one needs the owner's approval, after our
script is live. Do not leave two banners on.

## Verify

After the owner saved: `check-install.mjs https://<host>/ --site <id>`, then
`verify-report.mjs --site <id> --url https://<host>/`. A password-protected site cannot be
reached by verification: say so.
