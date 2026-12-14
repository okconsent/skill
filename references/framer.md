# Framer

Detected by Framer assets (`framerusercontent.com`) in the served page. There
is no Framer plugin yet. The code goes into the project's Custom Code. It is
an owner step in Framer: you prepare the code and the exact place, the owner
pastes it and publishes.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Owner: Framer project > **Project Settings** > **Custom Code** tab > **Add
Script**. Name it "OKConsent". Paste the code. Choose the **start of
`<head>`** as the place, all pages, and run it **Once**. Save, then publish the
Framer site.

```html
<script src="https://…/s/<site-id>.js"></script>
```

Framer's documentation:

- [How to add custom code](https://www.framer.com/help/articles/how-to-add-custom-code/)
  — the Custom Code tab, Add Script, "Choose where the code should be placed on
  your site", and how often the code should run ("Once" or "Run on every page
  visit").
- [Custom code lesson (Framer Academy)](https://www.framer.com/academy/lessons/custom-code)
  — "Framer provides positions at the start or end of the head and body." and
  "Framer does not load Custom Code in the canvas preview. Publish the site and
  open the live page in a browser to test the script."
- [Custom code in the Plugin API](https://www.framer.com/developers/custom-code)
  — the locations `headStart`, `headEnd`, `bodyStart` and `bodyEnd`;
  `headStart` "Injects the code snippet at the start of the HTML `<head>` tag".

## Rules for Framer

- Place it at the **start of `<head>`**, not the end of the head and not the
  body. It is the one platform in this list with a documented start-of-head
  position. Other custom code of the project goes in the end positions.
- Framer's help page does not state which site plan Custom Code needs. If the
  tab is missing or the script does not appear on the published site, check the
  owner's plan in Framer; do not guess.
- Framer does not list how multiple start-of-head scripts are ordered. Keep
  ours the only one at the start of `<head>`.
- "Once" or "Run on every page visit": use **Once** (Framer describes it as the
  option for code that is set up a single time). If the verification finds the
  banner missing after navigating between pages, tell the owner and try the
  other option; **the verification scan decides.**
- Check the published site: custom code does not run in the canvas preview.
- Not through Google Tag Manager. See its reference.
- Embeds on Framer pages (YouTube, Maps, forms) are blocked by the site
  configuration, not by Framer. Review them in the scan.

## Other cookie banners

Banners in Framer are Custom Code entries (Cookiebot, Usercentrics, iubenda,
Termly, CookieYes, Finsweet Cookie Consent) or a component or plugin. Look in
Project Settings > Custom Code (all four positions) and search the pages for
code components. Remove them after our script is live, **with the owner's
approval**, then publish. Leave no `type="text/plain"` markers behind.

## Verify

After the owner published: `check-install.mjs https://<host>/ --site <id>`,
then `verify-report.mjs --url https://<host>/`.
