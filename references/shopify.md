# Shopify

Detected by `layout/theme.liquid` and `config/settings_schema.json` (a theme
repository or Shopify CLI checkout), or by `cdn.shopify.com` in the served
page. The code goes into the theme, and it works for the storefront.

## Required: consent in every region

After the install, the owner sets Shopify's consent regions to every region
([below](#after-publishing-shopifys-banner-then-every-region)), in Shopify's
admin, and approves it. Without it, Shopify's server sets its analytics and
marketing cookies, `_shopify_analytics` and `_shopify_marketing`, with the
first page a visitor opens, before any choice, for visitors from a region that
does not require consent. No script can hold or delete them.

Shopify: "For regions that are configured to require consent, non-essential
purposes are not allowed by default until consent is given. For other regions,
the default behavior is to allow all processing purposes." Its
[guide for third-party banners](https://help.shopify.com/en/manual/privacy-and-security/privacy/customer-privacy-settings/privacy-settings#third-party-cookie-banner):
"If these regions don't match, then non-essential data can be processed before
a visitor provides consent." With the step done, Shopify's first response sets
only its essential cookie, `_shopify_essential`, before any choice and after a
refusal.

## Install

This creates or links the site and prints its `siteId` and the code:

```sh
node scripts/site.mjs --domain <host>
```

Put the code in `layout/theme.liquid`, directly after `<head>` and **above**
`{{ content_for_header }}`:

```liquid
<head>
  <script src="https://…/s/<site-id>.js"></script>
  <meta charset="utf-8">
  …
  {{ content_for_header }}
```

Shopify itself may still put one script of its own above ours, at the very top
of `<head>` (`data-source-attribution="shopify.exit_interstitial"`): no theme
can move it, so ours still counts as first. The banner's script does not warn
about it, and OKConsent's check does not count it either.

Where the theme's code is edited, Shopify marks our line red ("Avoid parser
blocking scripts by adding `defer` or `async`") and offers a one-click fix. Leave the line as it
is, and tell the owner to: with `defer` or `async` the script starts too late
to hold anything back.

Work on a copy, not on the live theme. Pull the theme, or work in a theme
repository:

```sh
shopify theme pull --theme <id>
```

Edit `layout/theme.liquid`, then push it as a new unpublished theme:

```sh
shopify theme push --unpublished --json
```

The **owner publishes the theme** (Online Store > Themes > Publish), or approves
you doing it: it puts the change live on the site. Without CLI access, the owner edits the code of
the theme in the admin (Online Store > the theme's menu > **Edit code** >
`layout/theme.liquid`, then **Save**) with the code you give them. Saved in the
live theme, the code is live at once; in a copy, once the copy is published.

Shopify's documentation:

- [Edit theme code](https://help.shopify.com/en/manual/online-store/themes/theme-structure/extend/edit-theme-code)
  — Online Store, then Edit code; editing theme code needs a purchased theme,
  and a theme update can drop code changes that are incompatible with it:
  duplicate the theme first as a backup.
- [Theme layouts](https://shopify.dev/docs/storefronts/themes/architecture/layouts)
  — `layout/theme.liquid` is "the default layout file, which must be included
  in all themes"; `content_for_header` "must be placed inside the HTML `<head>`
  tag"; general layouts "apply to all non-checkout pages".
- [Load critical resources before `content_for_header`](https://shopify.dev/docs/storefronts/themes/best-practices/performance/load-critical-resources-before-content-for-header)
  — "What sits above the tag reaches the browser first."

## After publishing: Shopify's banner, then every region

Shopify's own order for a third-party banner, in Shopify's words: our banner
is on once the theme with our script is published; then, in Settings >
Customer privacy > Cookie banner, the owner:

1. Removes Shopify's own cookie banner: "If Remove cookie banner is available,
   then click … > Remove cookie banner, and then click Remove." Shopify asks to
   confirm: "Make sure that you've set up an app to show a cookie banner in the
   regions that require it. Automated settings will be turned off." Removing it
   before ours is live leaves the store without a banner. Do not leave both
   banners on. Shopify then shows a notice to add a cookie banner to the
   store ("Add a cookie banner to your store" in the English admin): that is
   expected while our banner is in place; leave it as it is.
2. **Required:** sets the consent regions to every region in the list: in
   the Regions section of Settings > Customer privacy > Cookie banner, Edit,
   tick each continent until "299 of 299 selected" shows, Save. Shopify's help names a menu item first ("If Set custom
   banner regions is available, then click … > Set custom banner regions.
   Otherwise, in the Regions section, click Edit. Select every region where
   your third-party app displays its cookie banner, and then click Save."); on
   the store we installed on, Edit under Regions was the way. Our banner shows
   everywhere, so Shopify must require consent everywhere too ("you can
   choose to use the cookie banner in any region"). A continent's checkbox
   selects its regions; there is no one control for all of them. The "All" tab
   there only filters the list and selects nothing. The owner does not use
   "Set up banner" there: that is Shopify's own banner.
3. When the setup found a custom pixel, sets each custom pixel to need
   consent ([Pixels](#pixels)).
4. Checks the result last: Settings > Customer privacy now shows
   `Consent required in …` next to Cookie banner, in Shopify's words. With
   every region selected it names the first two and counts the rest, for
   example "Consent required in Afghanistan, Åland Islands and 235 other
   regions".

No market is needed for this. Shopify ties markets only to its automated
settings, which configure its banner "for visitors in the UK and EEA regions,
if you have active markets in these regions"; for regions set by hand Shopify
says "you can choose to use the cookie banner in any region".

## Pixels

Shopify runs app pixels and custom pixels itself, in its pixel manager, on the
storefront and on the checkout pages, which do not carry our script. Our
script does not hold them: it tells Shopify's Customer Privacy API the
visitor's choice, and the pixel manager follows it. In Shopify's words:

- App pixels: "Shopify's pixel manager will only load your pixel if there is
  visitor permission for all of the settings that your pixels declares as
  required" ([Pixel privacy](https://shopify.dev/docs/api/web-pixels-api/pixel-privacy)).
  An app that declares nothing gets Shopify's default, "`marketing: true`,
  `analytics: true`, and `sale_of_data: "enabled"`"
  ([Build web pixels](https://shopify.dev/docs/apps/build/marketing/build-web-pixels)).
- "In regions where customers must consent to tracking, app extension
  callbacks are executed only after consent is given. All previously-registered
  events are then replayed" ([About web pixels](https://shopify.dev/docs/apps/build/marketing/pixels)):
  a page view before the choice reaches the pixel once the visitor accepts.
- Custom pixels: each has its own Permission setting. "By default, new pixels
  require Marketing and Analytics permissions"
  ([Pixels overview](https://help.shopify.com/en/manual/promoting-marketing/pixels/overview)).
  A pixel set to Not required runs without the visitor's permission.

**The owner's step for custom pixels**, when the setup found a custom pixel
(the scan's note `shopify-custom-pixels`). In Settings > Customer events, for
each custom pixel (in the "Pixels" list, the ones without an app's logo):
Customer privacy > Permission > **Required**,
with **Marketing** and **Analytics** ticked, then **Save**. Shopify's help names
a "Custom pixels" tab there; the admin may list the pixels without it
([Manage your custom pixels](https://help.shopify.com/en/manual/promoting-marketing/pixels/custom-pixels/manage)).
It matters for a pixel someone set to Not required earlier: it runs without
consent. The owner does this in Shopify's admin, or approves you doing it.

What this does not cover:

- An app pixel that declares every purpose `false` runs without consent:
  Shopify calls that "strictly necessary / essential". The app decides it; the
  owner cannot change an app pixel's settings ("determined by the third-party
  app partner, and can't be changed"), only view them (Settings > Customer
  events, the pixel's menu > View customer privacy) and remove the app
  ([App pixels](https://help.shopify.com/en/manual/promoting-marketing/pixels/app-pixels)).
- An app pixel that Customer events marks "Always on" (Judge.me's, for one)
  cannot be changed by the owner there either. Shopify passes the visitor's
  choice to it, and OKConsent's check shows whether anything still goes out
  before consent; on the store we installed on, Judge.me's pixel sent nothing
  before consent.
- Before any choice and after a refusal, Shopify can still fetch its pixel
  sandbox and the pixels' code from the store's own host
  (`/web-pixels@…/…`, `/web-pixels/strict/app/…`). Shopify holds back what a
  pixel does, not this loading. The loader's reports about its loading wait
  for consent: our script holds them at the addresses the scan saw
  ([Rules for Shopify](#rules-for-shopify)).
- Shopify's pixel manager sends its own events to Shopify's event collector at
  the store's own address (`/.well-known/shopify/fec/produce`), before any
  choice and after a refusal too. Each event carries the visitor's consent
  flags, the purposes the visitor allowed. Shopify's performance script sends
  to the same address only once Shopify's consent allows analytics or
  marketing: it needs the `_shopify_y` token, which it reads only then. In
  Chromium it may send these events and its Monorail reports with
  `fetchLater`, when the visitor leaves the page. Our script holds its
  Monorail reports until consent, but not these events, and what Shopify does
  with their consent flags on its side is up to Shopify.
- Another cookie banner that grants consent through Shopify's API opens a
  window of about 100 ms per grant, in which Shopify's pixels can act on the
  grant too ([Other cookie banners](#other-cookie-banners)).
- A cookie a pixel set while the visitor allowed it stays after a withdrawal.
  Our script deletes only the cookies of the services in the site's
  configuration, and a pixel's own cookies are none of them. The pixel itself
  is held again: Shopify loads it only after a new consent.

The scan reports these pixel paths once, as a note (`shopify-pixels`), not as
questions for the owner, and a custom pixel of the store's own once more, as
the note `shopify-custom-pixels` with the step above.

## Rules for Shopify

- Above `content_for_header`: Shopify apps and its own scripts are printed
  there. Do not edit `content_for_header` itself. Scripts that apps inject land
  after it "regardless of how you arrange your layout", which is why ours goes
  above it.
- Only `theme.liquid` and other general layouts. Checkout pages use their own
  layout (`checkout.liquid` is deprecated; checkout extensibility is Plus-only
  or app-based) and **do not carry the script**. Tell the owner.
- Every layout file that has its own `<head>` (a custom `layout/*.liquid`) needs
  the code too.
- Not through "Additional scripts", a tag manager, or an app embed that
  injects it later. Google Tag Manager: see its reference.
- **Customer Privacy API:** Shopify applies the choice its
  [Customer Privacy API](https://shopify.dev/docs/api/customer-privacy)
  records to "Shopify-managed surfaces, like pixels, audiences, and checkout",
  and to its own cookies. For
  the services of the site's configuration that Shopify holds this way (those
  with `consentInterface`, such as Shopify's own analytics and marketing), our
  script tells the API the visitor's choice: after every decision, and all
  purposes off after a withdrawal. A purpose that no such service stands for
  stays off. Each purpose has at most one such service, and it always needs
  consent: the configuration is refused if one is marked as needing none.
  Without an
  action of the visitor on the page it records only
  three things:
  - the visitor's own earlier choice, when Shopify holds none (for example
    after the visitor decided on another domain);
  - "no" for purposes the visitor's current choice does not allow, and
    nothing for the others:
    - every purpose Shopify has a "yes" for, when we hold no valid choice: a
      returning visitor who chose in Shopify's own banner or in a previous
      consent app and has no OKConsent choice yet (the most common case,
      right after installing), a published change to what visitors are asked
      to consent to, an expired choice, or a withdrawal that did not reach Shopify before the
      page reloaded;
    - every purpose Shopify processes without an answer and the visitor has
      not allowed in our banner, with or without a stored choice: on a store
      whose privacy region needs no consent, Shopify allows every purpose
      until the visitor says no;
    - the ones Shopify still has a "yes" for and the current choice does not, when a
      narrower choice never reached Shopify, or for a purpose no service of
      the site stands for;
    - with a stored choice, the refused ones Shopify has no answer for, or
      every refused one when our script cannot read what Shopify recorded.

    A "yes" the choice keeps is not recorded again, and a purpose Shopify
    has no answer for and does not process is left alone when the visitor
    allowed it or was never asked about it, and always when no choice is
    stored. A stale "yes" would let Shopify track while the visitor's current
    choice says no.
  - "no" again whenever another consent tool on the page grants through
    Shopify's API what the visitor's current choice does not allow, at most
    3 times after the page loads and 3 times again after each choice in our
    banner ([Other cookie banners](#other-cookie-banners)).

  On a store whose privacy region needs no consent, first visits record "no"
  entries in Shopify's consent audit log for the purposes the visitor has not
  allowed; the owner avoids them with the required regions step
  ([above](#after-publishing-shopifys-banner-then-every-region)).

  It never turns a "no" on Shopify into a "yes" without a decision in our
  banner. In a region that requires consent it never records a first visit
  for the visitor, while Shopify's `…Allowed()` methods answer; a missing or
  failing one counts as allowing, so that purpose gets "no". While Shopify
  holds no answer of the visitor, a stored choice is sent whole, as the
  visitor made it. These "no"
  entries show in the merchant's consent audit log, which Shopify keeps per
  consent ID, without a click of the visitor behind them. Tell the owner to
  expect them after installing: on their first page view with OKConsent,
  returning visitors who had allowed Shopify's analytics or marketing get
  "no" for those, so the log shows a burst of entries and Shopify's own
  analytics and marketing stay off for those visitors until they decide in
  our banner. It never sends the US data-sale opt-out (`sale_of_data`) and
  never reads Shopify's cookies, as Shopify's documentation asks.
- **Before a choice Shopify follows the store's own regions:** the required
  regions step ([above](#after-publishing-shopifys-banner-then-every-region))
  sets them.
- What our script cannot hold: what Shopify's own code sends on a page before
  the API has loaded there. Example: the visitor accepted, then the owner
  published a change to what visitors are asked to consent to; our banner asks
  again, but on that first page
  view Shopify still has the earlier choice until our script has told it
  otherwise. The verification scan shows what runs before consent; report
  what it found, and do not claim more than the scan shows.
- Shopify's server sets its cookies with the page's first response,
  `HttpOnly`, for a year, where no script can hold or delete them. With the
  required regions step, that is only its essential cookie,
  `_shopify_essential`; without it, for visitors in a region that does not
  require consent, it also sets `_shopify_analytics` and `_shopify_marketing`.
- Shopify's web-pixels loader, inline in the store's page, reports its own
  loading to the store's own address before any choice and after a refusal
  too: the page's address with its query string (so a click ID such as
  `gclid` or `fbclid` goes along, which the page's own request already sends
  to the same server), the shop's ID, and, if a script set it, the cookie
  `_shopify_s`. Our script holds that cookie until the visitor consents and
  deletes it when they withdraw or take statistics back, so the reports
  carry no visitor ID; a
  `_shopify_s` set before our script loaded stays until a withdrawal, or
  until the visitor takes statistics back, at most 30 minutes after its last
  use. Our script also holds the reports
  themselves, at the store's Monorail addresses the scan saw, until the
  visitor consents to statistics.
- A "Sign in with Shop" button on the store's own pages works only after the
  visitor consents to marketing; the store's sign-in page works before any
  choice.
- **hCaptcha on the store's forms:** Shopify's own form code loads hCaptcha,
  a spam protection by Intuition Machines, Inc., when a visitor uses a
  contact, newsletter, comment or (legacy) customer account form. The scan
  proposes hCaptcha for every Shopify store; with it in the configuration, our
  script holds it until consent and asks for it right after the form,
  „Spamschutz von hCaptcha für dieses Formular“; once the visitor loads it
  there, the form can be sent. A visitor who does not consent cannot send the
  form, and can still reach the owner by the email address in the legal
  notice (Impressum).
  Tell the owner, and that they can switch hCaptcha off in Shopify instead:
  Online Store > Preferences > Spam protection.

## Other cookie banners

Apps (Pandectes, Consentmo, CookieYes, Cookiebot, Usercentrics, iubenda,
Termly and others) add a theme app embed or a script tag: Online Store > Themes >
Customize > App embeds, and Settings > Apps. Removing an app embed or
uninstalling the app needs the owner's approval, after our script is live. Code
in `theme.liquid`, `snippets/` or `assets/` you remove by hand, after the same
approval. Keep `type="text/plain"` on scripts that need consent. Replace the
old banner's attributes with `data-okc-service` and move any `src` to
`data-okc-src`. Delete scripts the site no longer needs.

The scan and the dashboard name each app they find. Pandectes and Consentmo,
two Shopify consent apps, are removed like this:

- **Pandectes** (Pandectes GDPR Compliance): if it loads the Google Tag Manager
  container (its Google Consent Mode integration with the container ID filled
  in), add the container's code to the theme first, or the tags stop loading.
  Then uninstall Pandectes GDPR under Settings > Apps. In `layout/theme.liquid`,
  and in `password.liquid` if it is there too, delete the Pandectes line at the
  top of `<head>`: `{% render "pandectes-rules" %}`, or a script tag with
  `pandectes-rules.js` or `pandectes-rules.min.js`. If "Pandectes Core" is
  still listed under App embeds, turn it off and save. Delete the cookie
  declaration and customer data requests pages the app created (Online Store >
  Pages).
- **Consentmo** (Consentmo GDPR Compliance): delete its scripts from
  `layout/theme.liquid`, the `consentmo-customcode-integration` script and its
  integration scripts (Google Consent Mode, Klaviyo and others); code inside
  them that should keep running goes back into the theme, held back with
  OKConsent's markup (`type="text/plain"`, `data-okc-service` with the id of
  its service in the configuration); code that needs no consent stays an
  ordinary script. Delete the
  customer data requests pages it created (Online Store > Pages). Then
  uninstall it: in its Dashboard, the three-dots menu > Uninstall. If
  "Consentmo GDPR Compliance" is still listed under App embeds, turn it off and
  save. Consentmo also sets the regions under Settings > Customer privacy, and
  its own guide says to deselect them after uninstalling: keep every region
  selected instead ([required](#required-consent-in-every-region)).

Until the other app is gone, it may grant consent in Shopify on its own, for
example as soon as the page loads. Our script turns each such grant back to
the visitor's choice, but each one is in force for about 100 ms (one round
trip of Shopify's server), and Shopify's own tracking and pixels can act on it
in that time. After 3 times our script stops and logs a warning in the
browser console, once per page: "Another consent tool on the page (…) keeps
granting consent in Shopify …", with the address of the app's script where it
can tell (an app that runs in an inline script of the page is not named). When
the visitor then chooses in our banner, the choice gets 3 turns
back of its own, so a refusal is not overridden by the next grant. Only
removing the app ends this.

## Verify

Before the check, the store must be open to everyone, without a password, or
the check reaches only its password page: in Online Store, click Private,
select Public and click Update (Launch store the first time). A store on a
free trial first needs a paid plan, chosen in Settings > Plan: Shopify asks to
"Select a subscription plan" before a store can launch. If it is private, tell
the owner, or open it with the owner's approval; the plan is the owner's to
choose.

Check the preview of the unpublished theme with `check-install.mjs
"https://<host>/?preview_theme_id=<theme-id>" --site <id>` (the owner may need to share the
preview link), then publish, then `verify-report.mjs --site <id> --url https://<host>/`.
