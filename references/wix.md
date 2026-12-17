# Wix

Detected by Wix static assets (`static.parastorage.com`, `wixstatic.com`) in
the served page, or `wix.config.json` / `@wix/*` in a Velo or Wix CLI project.
The code goes into Wix's custom code, and it works. It is an owner step in the Wix dashboard: you
prepare the code and the exact settings, the owner pastes it.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Owner: Wix dashboard > Settings > Custom code (Development and integrations) >
Add custom code > paste the code. Choose:

- Add code to pages: **All pages**; load the code on **each page** the visitor
  opens (not "once per visit") until verification shows once is enough.
- Place code in: **Head**.
- Name it "OKConsent".
- Apply.

```html
<script src="https://…/s/<site-id>.js"></script>
```

Wix needs a published site with a connected domain for custom code. Wix's page
does not state a plan requirement; if the entry is missing, check the owner's
plan and say so. The code belongs to one domain: "If you assign a different
domain to your site, your code snippets will be deleted."

Wix's documentation:
[Embedding custom code on your site](https://support.wix.com/en/article/embedding-custom-code-on-your-site)
— "Go to Settings in your site's dashboard. Click Custom Code in the
Development & integrations section. Click + Add Custom Code at the top right."
Place code in: Head, Body – start or Body – end.

## Last: Wix's own cookie banner, if the site shows it

Wix's banner is opt-in. If the site shows Wix's own cookie banner
(Usercentrics for Wix), turn it off once our code is applied, with the owner's
approval: Wix dashboard > **Cookie Consent Banner**, then turn off the **Show
banner** toggle. Wix: "You can use the toggle to disable your banner if you
need to"
([Displaying a Usercentrics for Wix Cookie Banner](https://support.wix.com/en/article/displaying-a-cookie-banner-on-your-site)).
Do not leave both banners on.

**The limit, for every Wix site; tell the owner.** Without Wix's banner, Wix
treats everything as allowed by default. Wix:
"If you don't have a cookie consent banner active, all cookies and scripts are
loaded when a visitor first enters your site", and "Every site's default consent policy initially allows
all types of cookies and related technologies"
([About consent apps](https://dev.wix.com/docs/build-apps/launch-your-app/legal-and-security/about-consent-apps.md)).
Our script sets Wix's policy as soon as Wix's consent manager is ready, so on
a visitor's first page, Wix may run its own tools for a short moment before
our script has told it the choice. Wix Analytics' own endpoint and Wix's
reports from the page are held until consent all the same (**The first page
view** below).

## Rules for Wix

- Wix does not say where in `<head>` Head custom code lands or whether its own
  scripts come first. "First in `<head>`" is the best the platform may allow;
  `check-install.mjs` may list Wix's own tags before ours. **The verification
  scan decides.**
- Use Custom Code with **Place code in: Head**, not the embed element of the
  Wix Editor (an HTML iframe on one page): that is a different feature and is not head
  code.
- Wix introduced new frontend security measures for custom code in December
  2025; some code that worked before may be blocked until their provider
  updates them. If the script does not load, check the browser console for a
  blocked-script message and tell the owner; do not work around it with other
  injection.
- Wix says tracking scripts such as Google Analytics, Google Tag Manager and
  the Facebook and TikTok pixels "do not work through custom code"; they are
  connected as marketing integrations. They are Wix-controlled: our script
  holds them only as far as Wix applies its consent policy (below) to them,
  which only a real site shows. The scan shows what loads. Say so in the
  report.
- **Consent policy:** Wix keeps a consent policy for each visitor in its
  [Consent Policy Manager](https://dev.wix.com/docs/sdk/host-modules/site/consent-policy-manager/introduction.md),
  with the categories `essential` (always on), `functional`, `analytics`,
  `advertising` and `dataToThirdParty`. For the services of the site's
  configuration that Wix holds this way (those with `consentInterface`, such
  as Wix's own analytics), our script sets that policy: the visitor's
  choice after a decision (`functional` for `preferences`, `analytics` for
  `analytics`, `advertising` and `dataToThirdParty` for `marketing`), and
  everything off after a withdrawal. A category that no such service stands
  for stays off. Each of `preferences`, `analytics` and `marketing` has at
  most one such service, and it always needs consent: the configuration is
  refused if one is marked as needing none.
- **On a page view without a decision** our script sets only what is
  needed. While Wix still has its default policy for the visitor (every
  category granted, or a restrictive default the site set), or when Wix's
  policy cannot be read (treated as Wix's all-granted default), it sets the
  visitor's earlier choice, or everything but `essential` off without one. Otherwise it turns off exactly the categories Wix still
  allows and the visitor's current choice does not, and leaves the others as
  they are. That happens when the stored choice is no longer valid or
  missing (then every category Wix allows), or when a narrower choice never
  reached Wix (then the refused ones). No valid choice means: a returning
  visitor who chose in Wix's own banner (Usercentrics for Wix) or in a
  previous consent app and has no OKConsent choice yet (the most common
  case, right after installing), a published change to what visitors are
  asked to consent to, an expired choice, or a withdrawal that did not reach Wix before the page
  reloaded. A stale "yes" would let Wix track while the visitor's current
  choice says no. It never turns a category Wix refuses back on without a
  decision in our banner. Tell the owner to expect this after installing:
  returning visitors who had allowed Wix's analytics or advertising get them
  turned off on their first page view with OKConsent, and Wix's own tracking
  stays off for them until they decide in our banner.
- **Wix's Consent Log:** Wix keeps one for the owner
  ([Managing Your Site's Consent Log](https://support.wix.com/en/article/managing-your-sites-consent-log);
  Privacy & Cookies > Visitor Data > Consent Log). It lists consent
  "collected through the Cookie Banner and/or the Do Not Sell Data link",
  and names "Custom Code" among what does not collect consent there. Wix
  does not say whether a policy our script sets appears in it; only a real
  site shows.
- **A grant applies after a reload.** Wix: "Changes to the consent policy take
  affect after the page is refreshed." Our script does not reload the page
  after a grant. Where the next page the visitor opens is a full page
  load, Wix's own tracking starts there. Where the site moves to the next page
  without reloading, a grant may apply only after a reload. Only a real site
  shows which.
- **The first page view:** Wix's default policy grants every category until
  the site has a default of its own or a policy is set for the visitor, and
  Wix stores a policy "through a network request", so "it's possible for
  the runtime's very first tracking call on that same page load to still see
  the prior policy" (Wix's guide
  [Manage Cookie Consent](https://dev.wix.com/docs/go-headless/wix-managed-headless/full-integration-astro/feature-guides/manage-cookie-consent.md)).
  Wix's remedy for certainty from the first page view is a restrictive default
  for the whole site, set with Wix's Update Consent Policy API; our script
  does not set it. Wix Analytics' own endpoint (`frog.wix.com/pa`) and Wix's
  error, performance and usage reports are held by blocking until consent all
  the same (the catalog's `wix-analytics` and `wix-monitoring`), so this gap
  leaves only what other scripts send under Wix's policy before ours applies.
  Report what the verification scan found before consent.
- **Wix's background worker:** Wix runs part of the site's code in a
  background worker, and that worker sends some of Wix's own error and
  performance reports itself (`panorama.wixapps.net`, `frog.wix.com/bpm` and
  `frog.wix.com/bolt-performance`), before any choice and after a refusal.
  Our script runs in the page and cannot hold what a worker sends; the same
  reports sent from the page are held until consent. Tell the owner.
- **Wix Forms and reCAPTCHA:** When a visitor sends a form made with Wix
  Forms, Wix loads Google reCAPTCHA Enterprise (`www.google.com/recaptcha/…`)
  for the form. The scan proposes Google reCAPTCHA for every Wix site; with it
  in the configuration, our script holds it until consent and asks for it
  right after the form,
  „Spamschutz von Google reCAPTCHA für dieses Formular“. Once the visitor
  loads it there, the form is sent. A visitor who does not consent cannot
  send the form, and can still reach the owner by the email address in the
  legal notice (Impressum). Tell the owner.

## Other cookie banners

Banners from the Wix App Market (CookieYes, Cookiebot, iubenda, Termly,
Usercentrics apps) or embeds: Dashboard > Apps (uninstall), Settings > Custom
code (delete the entry). Remove them after our script is live, **with the
owner's approval**.

## Verify

After the owner applied the code: `check-install.mjs https://<host>/ --site
<id>`, then `verify-report.mjs --site <id> --url https://<host>/`.
