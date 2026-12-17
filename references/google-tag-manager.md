# Google Tag Manager

Use this when the site is controlled through a GTM container and nothing else
can be edited, or when the site already uses GTM. **For German sites: load the
script directly in `<head>`, not through GTM.** A German court has ruled that GTM itself needs consent, and loaded through
GTM the script is not first, so blocking would rely on Consent Mode and tag
triggers instead of our script. Use the platform's own reference (Next.js,
WordPress, Shopify, ...) to put the script in the page. When the container is
all the owner can edit, install OKConsent's Tag Manager template (below): it
sets the Consent Mode defaults and loads the site's script.

## Recommended: direct script, GTM stays

The page loads our script first in `<head>`. Where the site's configuration has
Google Tag Manager as a service that needs consent, our script holds the
container back until the visitor agrees. The tags the container then fires are
created by its script (by code, after ours), so those whose service is in the
configuration are held too; a tag whose service is not in it fires with the
container. Check the container's tags against the configuration's services,
and remove the tag of another cookie banner (below). The container's own `<script src=".../gtm.js">`
tag, when the page has it as a plain tag instead of the inline container code,
and that code's `<noscript><iframe>` are page markup: change the first to the
explicit markup by hand, and remove the second if visitors without JavaScript
must not be tracked (it loads only with JavaScript off).

## Only if the owner insists on GTM

1. Say once: not recommended, not first in the page, and a German court has
   ruled that GTM itself needs consent. Get the owner's decision in writing in the
   report.
2. Download the template's file,
   [okconsent-gtm-template.tpl](https://okconsent.com/downloads/okconsent-gtm-template.tpl).
   In the container: Templates > Tag Templates > New, then the three-dot menu
   (⋮) > **Import**; choose the file and Save.
3. Tags > New, tag type **OKConsent Consent Banner and Consent Mode**. Enter
   the site ID (`siteId` from `node scripts/site.mjs --domain <host>`) in
   **Site ID** and leave the other fields as they are. The template loads the
   site's script itself.
4. Trigger: **Consent Initialization - All Pages**, so it fires before other
   tags. Do not use All Pages or DOM Ready.
5. OKConsent switches Google Consent Mode on by itself: once a service in the
   site's configuration uses it (Google Analytics, Google Ads, Google Tag
   Manager and others), also one added later, and when the owner opens the Tag
   Manager guide in the dashboard. Check that `consentMode.enabled` is true. If
   the owner switched it off (the dashboard's Banner page, "Use Google Consent
   Mode v2" under "More settings" > "Behavior"), Google's tags never get the
   visitor's choice, and the site check fails with that one step to switch it
   on again.
6. Google's tags check Consent Mode themselves (built-in consent checks).
   Every other tag that sets cookies needs **additional consent checks** in its
   consent settings, so that it waits for the visitor's choice; our script
   updates Consent Mode, and only tags that check it react.
7. Preview in GTM, then publish the container version. That is a publish in a
   system the owner controls: the owner publishes or approves you doing it.
8. `check-install.mjs` will not find the script in the HTML (the template
   loads it). `verify-report.mjs` is the only check, and a verification failure
   because our script ran after a tracker is likely. Report it as it
   is.

## Other cookie banners in the container

Look for a tag that loads the other cookie banner: a provider's template (Cookiebot CMP,
Usercentrics, consentmanager, CookieYes) or a Custom HTML tag, often on
Consent Initialization. Also look for tags that set Consent Mode defaults. With
the owner's approval, after our script is live: **pause** the tag, publish a
container version, check the page, then delete it and publish again. Make sure
no tag but OKConsent's template sets Consent Mode defaults; two sets of
defaults conflict.

## Verify

`verify-report.mjs --site <id> --url https://<host>/`, run after the container version is
published. If the owner uses GTM Preview mode, it does not apply to the scan.
