# Webflow

Detected by `data-wf-site` / `data-wf-page` in a Webflow export or the served
page. The code goes into the site's custom code, and it works. This is an owner step in the Webflow Designer or
Project settings: you prepare the code and the exact place, the owner pastes
it (or runs it, if they gave you access).

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Owner: Webflow site > Site settings > Custom code > **Head code** > paste the
code, save, then publish the Webflow site (publish all domains).

```html
<script src="https://…/s/<site-id>.js"></script>
```

Webflow sites exported as code are plain HTML: use [html.md](html.md) instead
and put the export live.

Webflow's documentation:
[Custom code in head and body tags](https://help.webflow.com/hc/en-us/articles/33961357265299-Custom-code-in-head-and-body-tags)
— "Visit Site settings > Custom code tab. Add your custom code in the Head code
section. Click Save changes." Plan: "If you have a Core, Growth, Agency, or
Freelancer Workspace, or if your site has an active Site plan, Site managers
and Designers can add custom code and scripts that apply to your entire site or
individual pages."

## Rules for Webflow

- Site-wide Head code, not a Code Embed element in the body and not page-level
  code: it must be on every page, in `<head>`.
- Webflow puts Head code "before the closing `</head>` tag". Its own tags come
  before it, and page-level code comes after site-wide code. Webflow does not
  say what its own tags load, so a few elements before the script in
  `check-install.mjs` can be expected; **the verification scan decides**.
  Anything else in the same Head code box (Google Analytics, Meta Pixel,
  chat widgets) must come **after** our line, or be left to the platform's
  blocking: put ours first in the box.
- Paste only the `<script>` tag: Webflow warns not to include `<html>`, `<body>`
  or `<head>` tags in custom code, or the layout breaks. Head code is limited to
  50,000 characters.
- Webflow says custom code "won't go live until your site is published".
  Check the published site, not the Designer canvas.
- Not through Google Tag Manager. See its reference.
- Webflow forms, Memberstack/Finsweet-style add-ons and embedded third-party
  widgets (YouTube, Google Maps, Calendly) are held only where the site's
  configuration has their service; Webflow does nothing for them. Review them
  in the scan, which proposes the services it saw.

## Other cookie banners

Cookie banners in Webflow are Head code or Code Embeds (Cookiebot, Usercentrics,
iubenda, Termly, CookieYes, Finsweet Cookie Consent), or an app. Look in Site
settings > Custom code (head and footer), and search pages for Code Embed
elements. Remove them after our script is live, **with the owner's approval**,
then publish. The `fs-cc` attributes of Finsweet Cookie Consent go too. A
script the old banner held back (`type="text/plain"`) keeps that type and gets
OKConsent's markup (`data-okc-service`, its address in `data-okc-src`), or is
deleted; never give it back its type or address, which would run it before
consent.

## Verify

After the owner published: `check-install.mjs https://<host>/ --site <id>`,
then `verify-report.mjs --site <id> --url https://<host>/`.
