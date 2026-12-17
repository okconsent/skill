# Squarespace

Detected by Squarespace assets (`static1.squarespace.com`) in the served page.
There is no Squarespace app. The code goes into Squarespace's Code
Injection, a plan feature. It is an owner step in the Squarespace dashboard:
you prepare the code and the exact place, the owner pastes it.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Owner: open the **Code Injection** panel of the site, paste the code into the
**Header** field, then **Save**.

```html
<script src="https://…/s/<site-id>.js"></script>
```

Squarespace's documentation:

- [Customize parts of your site with code injection](https://support.squarespace.com/hc/en-us/articles/205815908-Customize-parts-of-your-site-with-code-injection)
  — "Code injection is available in the Core, Plus, Advanced, and some legacy
  billing plans." and "Header: Code added here is injected into the `<head>`
  tag on every page in your site."
- [Add custom code to your site](https://support.squarespace.com/hc/en-us/articles/205815928-Add-custom-code-to-your-site)
  — "To add JavaScript to a code injection field, surround the code with
  `<script></script>` tags."

## Rules for Squarespace

- Header field, not Footer and not a Code Block on one page: the Header is
  injected into `<head>` of every page; the Footer is injected before the
  closing `</body>` tag.
- Squarespace does not say where in `<head>` the injected code lands, or
  whether its own tags come before it. "First in `<head>`" is the best the
  platform may allow: **the verification scan decides.** Anything else in the
  same Header field (analytics, pixels, chat widgets) goes **after** our line.
- Code Injection runs on the live site. To check the page with custom code,
  Squarespace says to open the site URL in a private or incognito window; the
  preview in Squarespace's editor can disable scripts after an injected-code error
  ("Disable Scripts in Preview"), which does not affect visitors.
- Checkout pages do not support code ("Checkout pages don't support code").
  Tell the owner: the script is not on the checkout.
- Squarespace support does not help with custom code; do not promise it.
- Not through Google Tag Manager. See its reference.

## Other cookie banners

Squarespace has a built-in cookie banner and describes using Code Injection to
adjust integrations depending on whether a visitor accepts cookies; both count
as other cookie banners. Third-party banners (Cookiebot,
Usercentrics, iubenda, Termly, CookieYes) are Code Injection entries or Code
Blocks. Look in the Header and Footer fields and search pages for Code Blocks.
Turning the built-in banner off or removing an entry needs the owner's
approval, after our script is live. Do not leave two banners on.

## Verify

After the owner saved: `check-install.mjs https://<host>/ --site <id>`, then
`verify-report.mjs --site <id> --url https://<host>/`. A password-protected site cannot be
reached by verification: say so.
