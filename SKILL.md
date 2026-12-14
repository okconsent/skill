---
name: okconsent
description: Adds consent management (cookie banner, tracker blocking until consent, Google Consent Mode) to a website and verifies it works. Use when asked to add or fix a cookie banner or cookie consent, block trackers before consent, make a site GDPR/TTDSG compliant, replace Cookiebot, Usercentrics, Complianz, CookieYes or another consent tool, or verify consent behavior. Covers Next.js, Nuxt, SvelteKit, Astro, plain HTML, WordPress, Shopify, Webflow, Wix, Squarespace, Framer, Ghost, Jimdo and Google Tag Manager. Needs an API key from the site owner.
license: MIT
compatibility: Node.js 20+ and network access to the product API. Works in any agent with a shell (OpenCode, Claude Code, Codex, Cursor).
metadata:
  version: "0.1"
---

# Consent management

Add consent management to a site and prove it works, without the dashboard.
The only things an owner does: sign up (which accepts the data processing
agreement, AVV), create an API key once, and approve what is listed under
"Approvals".

`okconsent` below means the CLI: `npx --yes @okconsent/cli`
(set `OKCONSENT_CLI` to run another command, for example
`node /path/to/main.js`). The names live in `scripts/product.mjs`. Every command takes `--json`: use it
and read the JSON, not the text. Exit codes: `0` ok, `1` failed, `2` approval
required.

## Hard rules

1. **Never remove an existing consent tool from a site without the owner's
   approval.** `okconsent remove-tools` exits `2` until the owner
   approved. Do not delete its script, plugin, package or set-up code by hand
   either: the approval covers a tool, however it is removed.
2. **Never publish without approval** unless the owner runs it. `publish` by
   your API key exits `2` with an approval link: hand it to the owner and stop.
   Do not look for another way to approve.
3. **Report the verification result as it is.** Failed, warned, or not run, say
   so. Never call an install "done" or "compliant" without a passed `verify`.
4. **The script is the first element in `<head>`, synchronous**: no `async`,
   `defer`, `type="module"`, and not injected by a tag manager, a consent
   plugin or other script. Anything before it can set cookies before consent.
   Use the address exactly as printed, including its `?src=…` (the install
   source; the CDN ignores it): do not strip or change it.
5. **No legal advice, no certification claims.** Legal assessments in findings
   are non-binding opinions; say that. Never claim IAB TCF or Google
   certification.
6. Never write the API key into files, logs, commits or chat. It comes only
   from `OKCONSENT_API_KEY`; do not run `okconsent login`, which writes the
   key into a file. Scan only sites the owner owns or test sites.
   Deploy to production only if asked.

## Approvals

| You do on your own | Owner approves |
|---|---|
| Create sites and drafts, scan, verify, edit the repository to install the script, propose removing old tools | Every publish; uncertain classifications (they come with the publish); removing an existing consent tool; publishing legal texts |

Ask for the approvals early and together (`publish` and `remove-tools`), then
wait. After the owner decided, run the **same command** again.

## Flow

**1. Authenticate.** Needs `OKCONSENT_API_KEY` in the environment; there is
nothing to log in. The first command that talks to the API (`site.mjs` in
step 3) checks the key. If it fails with `not_logged_in` (no key) or
`unauthenticated` (the API rejected the key), stop and ask the owner to create
a key in the dashboard (API keys), set it in the terminal that starts the agent
with `read -rs OKCONSENT_API_KEY && export OKCONSENT_API_KEY` (paste the key,
press Enter) and start the agent again; not `okconsent login`, whatever the
error message says. If a command fails with `avv_not_accepted`, this
organization has no accepted data processing agreement (AVV): stop and ask the
owner to accept it in the dashboard under Data processing, then repeat the
command. Do not look for another way. These are the only dashboard steps.

**2. Detect the platform.**
`node scripts/detect-platform.mjs <project-dir> [--url <owner's live site>]`
prints `platform`, `reference` and whether Google Tag Manager is present. Read
that one reference now, and no other. For a hosted platform with no project
directory pass only `--url`. `unknown` or several matches: ask the owner.
Remember the domain the site is served from (`example.com`), and whether the
site is for Germany: if yes, GTM is not a way to load the script (rule 4).

**3. Create the site and scan.**
`node scripts/site.mjs --domain <host>` creates or links the site and prints
`siteId` and the snippet (it runs `init --no-install`: it writes
`.okconsent.json` in the current directory and edits no page, so run it
in the project directory; it refuses a project already linked to a site of
another domain). Then
`node scripts/scan-report.mjs --site <id> --url https://<host> --create-draft`
scans the live site as it is today (before our script) and creates a draft from
the proposal. (`okconsent scan --json` is the same with all evidence.)

**4. Review findings.** The report has `services` (proposed, blocked until
consent), `pending` (uncertain items that need an owner's decision),
`findings` (technical first, then legal assessments), `consentToolsFound` and
`notes`. Summarize for the owner in a few lines: trackers found, what the
proposal blocks, pending decisions, old consent tools. Do not decide pending
items yourself. If `next` says nothing or not everything was read, the site is
not clean: find out why (wrong URL, blocked, login) and scan again.

**5. Install.** Follow the reference. Code-based sites:
`okconsent init --site <id> --json` edits the project (see `files`) and
writes `.okconsent.json`. It also turns the tags of the services that
need consent (from the draft step 3 made) into explicit markup, so the browser
requests nothing from them before consent (`tags.converted`); run it after the
draft exists, and again whenever the draft's services change. Show the diff.
A converted tag loads only once a published runtime knows its service: when
`tags.deployAfterPublish` is `true` (the services come from the draft), deploy
the changes only once the publish is live. `init` converts a tag once and
leaves one that has `data-okc-service`: run it again after services are added,
but when a service is renamed or removed in the configuration, its converted
markup keeps the old id and never loads, so change the id by hand.
Hosted platforms: the reference has the steps for the snippet. Then publish:
`okconsent publish --json` (exit `2` is normal: hand the link to the
owner, stop, repeat afterwards). The script answers only after the first
publish, and the site has to be deployed for the page to carry it.

**The footer link.** Where `init`, `status` or `publish` has
`footerLinkWarning`, the owner chose a banner without its floating button:
visitors can change or withdraw their consent only through a link on the site.
Add the link the warning ends with (`<a href="#" data-okc-open>…</a>`, its text
in the banner's language) to the footer of every page, in the layout, footer
component or theme part that every page shares. On a hosted platform, add it
where the platform lets you add your own HTML to the footer that every page
shares; where you cannot change that, give the owner the line and say where it
goes. Pass the warning on to the owner word for word.

**Tags `init` cannot reach.** A tag of a service that needs consent that stands
in the HTML is fetched by the browser before our script can stop it, and that
sends the visitor's IP address to the third party. `init` lists what it left in
`tags.notConverted` (`reason` and `detail` say why). It cannot see markup a CMS
or tag manager writes, templates outside the project, or hosted platforms.
Convert each by hand, with the service ids from `scan`'s `services`. On Next.js,
`next/script` and `@next/third-parties` are not converted to markup (React
preloads their files): `init` renders them through a `ConsentGate` and lists
those it could not in `tags.notConverted`; wrap them as the Next.js reference
shows.

```html
<script type="text/plain" data-okc-service="<id>" data-okc-src="https://…"></script>
<iframe data-okc-service="<id>" data-okc-src="https://…"></iframe>
<img data-okc-service="<id>" data-okc-src="https://…" alt="">
<link rel="stylesheet" data-okc-service="<id>" data-okc-href="https://…">
```

A script's original `type` (`module`) goes in `data-okc-type`; several services
for one tag go space-separated in `data-okc-service`. The runtime releases the
scripts of a service in document order and waits for each synchronous one. A
synchronous script directly followed by an inline script (`reason`
`dependent-inline`): read the inline script. If it uses what the script defines,
convert both with the same `data-okc-service`, the inline one as
`<script type="text/plain" data-okc-service="<id>">`; leaving it plain runs it
before the script it needs. If it is unrelated first-party code, convert only
the script: holding the inline one until consent breaks the page for visitors
who never consent. Remove `preload`,
`prefetch` and `preconnect` hints to those hosts: a hint is a request too.
Scripts that create the element by code (the Google Tag Manager, Google
Analytics and Meta Pixel loader snippets) need nothing. Check with `verify`:
`no-activity-before-consent` and `no-activity-after-reject` fail every request
of such a service to a third-party host, and the report names the host and the
tag still to convert.

**6. Remove old consent tools.** `init --json` lists `consentTools` with exact
edits. Two banners must never show, so the old tool goes when ours goes live.
Code: `okconsent remove-tools --site <id> --json` (exit `2`: approval
link to the owner; after approval run it again; it applies only the automatic
edits and lists what is left for you; do those by hand only for approved
tools). It keeps the site's own code in an inline script or JavaScript file;
where that code is mixed with the old tool's, it leaves the script or file
unchanged and the `manual` edits name the `lines` to change: change only those,
as their `action` says, and keep the rest. It deletes a copy of the old tool's
own file that the site hosts only when no other file names it; otherwise the
`manual` edits list each place. Links and buttons wired to the old tool's
settings the way its documentation says get `data-okc-open` automatically
(`switch-control`), so a click opens OKConsent's settings instead of
navigating; one that also goes to another page, submits a form or holds a link
is `manual`: give it `data-okc-open` only if it should open the settings
instead. Markdown pages are never edited. Other edits with `attribute` are calls into the old tool
from the markup (`onclick`, `href="javascript:…"`): change them as their
`action` says (a link or button that opens the cookie settings gets
`data-okc-open`). WordPress and Google Tag Manager have no automatic path beyond plugin
folders in the repository: follow your reference, after the same approval.
Scripts the old tool held back (`type="text/plain"`) keep that type and get
OKConsent's markup (`data-okc-service`, the address in `data-okc-src`), or are
deleted; never give them back their type or address, which would run them
before consent. Calls into the old tool's API stop working (use
`okconsent.open()` and `okconsent.has(...)`).

**7. Verify.** After deploy:
`node scripts/check-install.mjs https://<host>/ --site <id>` (script first,
once, synchronous; on a Next.js app router page Next's own scripts may come
before it, and the verification decides), then
`node scripts/verify-report.mjs --site <id> --url https://<host>/`. `passed`
needs zero technical problems. On failure fix, deploy, repeat, at most three
rounds. Services in `unheld` are ones OKConsent's script holds nothing of: for
them follow `unheldAdvice` (change their tags so that they load only after
consent, and add them to the configuration if missing), not their problems'
recommendation. Free plan: 10 verifications are free until the first pass, then one a
month, and the first verification after a publish (or going back to an
earlier version) that changes which services wait for consent, how they are
held, or the Consent Mode setting, is free. Once a verification has passed,
such a publish starts that verification itself (the bundle's
`checkScanId`) once the new script is served. On `plan_limit` stop, report
`details.resetsAt`. On `site_read_only`
(downgraded plan) stop too: only the owner can fix it. Scans reach only public
addresses: a site on `localhost` or a private network cannot be checked, so use
a staging or preview address that is reachable from the internet.

**8. Unknown trackers.** `verify-report.mjs` lists `trackers`: tracking no
service accounts for, listed only when the value of a cookie that identifies
the visitor went to that company. A suspected one (no value seen) is only a
warning: do not add it, tell the owner. The entry has the evidence: do not read scripts or scan
again. Run its `add` command (`service add --tracker <id> --json`): a custom
service blocking its cookie, storage keys and requests. Exit `2`: the owner approves; run it again. Then `init`, publish,
deploy, step 7. Tell the owner (step 9): service ID, what it blocks, `evidence`;
provider and purpose are placeholders: until the owner names its company and
purpose, the banner keeps it blocked and does not offer it to visitors, and
after that it waits for consent. Its `facts` (`profiling`, `outsideEea`) are
`unknown`: once it is offered, the banner's first screen says "cannot be ruled
out" about profiles and processing outside the EEA, never "no". Do not set them
to `yes` or `no` unless the vendor's documentation says so; tell the owner.

**9. Report.** Short and factual: platform; site ID; files changed (or
snippet placed where); approvals asked, link, decided or still pending;
verification result with counts, problems and warnings left; trackers added;
what remains manual or undeployed. Where a scan, verification or status has
`serviceNotesLine`, pass it on to the owner word for word: it points to notes
about their site's services on the site's overview. Pass on a
`footerLinkWarning` word for word too, and say where you added the link. End with: legal
assessments are non-binding opinions, not legal advice.

## Scripts

Dependency-free Node 20+, JSON on stdout, nothing but reads except `site.mjs`
(creates the site and the project file through the CLI).

| Script | Does |
|---|---|
| `scripts/detect-platform.mjs` | Platform and reference from a directory and/or `--url` |
| `scripts/site.mjs` | Create or link the site for a domain; prints ID and snippet |
| `scripts/scan-report.mjs` | CLI `scan`, shortened to services, pending items, findings, notes |
| `scripts/check-install.mjs` | Script once, first in `<head>`, synchronous in delivered HTML (Next's own scripts may precede it on the app router) |
| `scripts/verify-report.mjs` | CLI `verify`, shortened to verdict, problems, warnings, next step |

## References

[Next.js](references/nextjs.md) · [Nuxt](references/nuxt.md) ·
[SvelteKit](references/sveltekit.md) · [Astro](references/astro.md) ·
[Plain HTML and server templates](references/html.md) ·
[WordPress](references/wordpress.md) · [Shopify](references/shopify.md) ·
[Webflow](references/webflow.md) · [Wix](references/wix.md) ·
[Squarespace](references/squarespace.md) · [Framer](references/framer.md) ·
[Ghost](references/ghost.md) · [Jimdo](references/jimdo.md) ·
[Google Tag Manager](references/google-tag-manager.md)
