---
name: okconsent
description: Adds consent management (cookie banner, tracker blocking until consent, Google Consent Mode) to a website and verifies it works. Use when asked to add or fix a cookie banner or cookie consent, block trackers before consent, make a site GDPR/TTDSG compliant, replace Cookiebot, Usercentrics, Complianz, CookieYes or another consent tool, or verify consent behavior. Covers Next.js, Nuxt, SvelteKit, Astro, plain HTML, WordPress, Shopify, Webflow, Wix, Squarespace, Framer, Ghost, Jimdo and Google Tag Manager. Needs an API key from the site owner.
license: MIT
compatibility: Node.js 20+ and network access to the product API. Works in any agent with a shell (OpenCode, Claude Code, Codex, Cursor).
metadata:
  version: "0.2.3"
---

# Consent management

Add consent management to a site and prove it works, without the dashboard.
The only things an owner does: sign up (which accepts the data processing
agreement, AVV), create an API key once, and approve what is listed under
"Approvals".

`okconsent` below means the CLI: `npx --yes @okconsent/cli@0.3.0`
(set `OKCONSENT_CLI` to run another command, for example
`node /path/to/main.js`). The names live in `scripts/product.mjs`. Every command takes `--json`: use it
and read the JSON, not the text. Exit codes: `0` ok, `1` failed, `2` approval
required.

## Hard rules

1. **Never remove an existing consent tool from a site without the owner's
   approval.** With the MCP server connected, ask with `request_approval`
   (`kind` `remove-tool`) and wait until it is `approved`. With the CLI only,
   ask the owner in the conversation, name the tool and the files and edits,
   and wait for an explicit yes before making any change that removes or
   disables that banner.
2. **Publish only the way the setup allows.** In a setup you run (the site was
   created with your API key, or the owner handed its setup to you in the
   dashboard), `publish` asks for no approval: it goes live, or it waits for
   the owner's decisions; send the owner its links once and run the command it
   names again until it is live (step 5). In any other setup, `publish` by your API key exits `2` with an
   approval link: hand it to the owner, wait until they decided, then repeat
   the same command. Do not look for another way to approve.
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
| Create sites and drafts, scan, verify, edit the repository to install the script, propose removing old tools | Every publish outside a setup you run (in a setup you run, none: it goes live, or the owner decides and publishes once); uncertain classifications (they come with the publish); removing an existing consent tool; publishing legal texts |

Ask for the approvals early and together (`publish` and removing an old
tool), then wait. After the owner decided, run the **same command** again.
Removing an old tool always needs its own approval, also in a setup you run.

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
`siteId` and the snippet, the line to add (it runs `init`, which writes
`.okconsent.json` in the current directory and changes no other file, so run
it in the project directory; it refuses a project already linked to a site of
another domain). Then
`node scripts/scan-report.mjs --site <id> --url https://<host> --create-draft`
scans the live site as it is today (before our script) and creates a draft from
the proposal. (`okconsent scan --json` is the same with all evidence.)
Use the service IDs and `requiresConsent` values from the actual draft. If
`draft.created` is `false`, the scan left an existing draft unchanged: do not
assume its services match the proposal. The CLI does not print the draft's
services (`status --json` has only its number): read them with the MCP tool
`get_config`, or with `GET …/sites/<id>/draft` of the REST API, the key sent
from `$OKCONSENT_API_KEY` in the header and never printed.

**4. Review findings.** The report has `services` (proposed, blocked until
consent), `pending` (uncertain items that need an owner's decision),
`findings` (technical first, then legal assessments), `consentToolsFound` and
`notes`. Summarize for the owner in a few lines: trackers found, what the
proposal blocks, pending decisions, old consent tools. Do not decide pending
items yourself. If `next` says nothing or not everything was read, the site is
not clean: find out why (wrong URL, blocked, login) and scan again.

**5. Install.** Follow the reference. On a code-based site, add the
`snippet` returned by `site.mjs` as the first element of `<head>`, in the files
the reference names. To print it again, run
`okconsent init --site <id> --source skill --json`. Then change the tags of the services that need consent
(below). Show the diff. Hosted platforms: the reference has the steps for the
snippet. Then publish with `okconsent publish --json`. The script answers
only after the first publish, and the site has to be deployed for the page to
carry it.

- **A setup you run** (the site was created with your API key, or the owner
  handed its setup to you in the dashboard): `publish` asks for no approval.
  With nothing for the owner to decide it goes live. Otherwise it waits for the
  owner, for up to 90 seconds per run: it writes their links to stderr at once
  and ends with exit `0` once the banner is live; if the owner is not done by
  then, it exits `1` with `error.code` `owner_decisions_pending`, the links in
  `error.details`, and the command to run next in `error.details.next`. Decide
  which case it is before you write to the owner, then send one message, once,
  in the sentences' language (`error.details.language`); if you see the links
  on stderr while `publish` still runs, send it then:
  - *Only details wait* (`error.details.details`, no `items` or `approvals`):
    send its `url` with its `sentence`, and tell the owner to fill in the
    missing details there and save: saving completes their part, and you
    carry on by yourself („Wenn Sie die fehlenden Angaben gespeichert haben,
    ist Ihr Teil erledigt; ich mache dann automatisch weiter.“ or "Once you
    have saved the missing details, your part is done; I then carry on by
    myself."). Then run `error.details.next`: it publishes once they have
    saved.
  - *Decisions wait* (`items` or `approvals`): send each `url` with its
    `sentence`, and end with one line with `error.details.overviewUrl`:
    „Wenn Sie alles beantwortet haben, wählen Sie auf der Übersicht „Banner
    bereitstellen“. Ich mache dann automatisch weiter; falls ich nicht mehr
    warte, sagen Sie mir Bescheid.“ or "Once you have answered everything,
    choose “Make the banner available” on the overview. I then carry on by
    myself; if I am no longer waiting, let me know." Then run
    `error.details.next`: it waits until the owner has published and ends
    with exit `0` once it is live.

  Whenever it ends with `owner_decisions_pending` again, run
  `error.details.next` again right away: do not write to the owner again and
  do not wait for their reply. After about 30 minutes in all, tell the owner
  you carry on when they say so.
- **Any other setup**: exit `2` is normal: hand the link to the owner, stop,
  and repeat the same command once they decided.

**The footer link.** Where `init`, `status` or `publish` has
`footerLinkWarning`, the owner chose a banner without its floating button:
visitors can change or withdraw their consent only through a link on the site.
Add the link the warning ends with (`<a href="#" data-okc-open>…</a>`, its text
in the banner's language) to the footer of every page, in the layout, footer
component or theme part that every page shares. On a hosted platform, add it
where the platform lets you add your own HTML to the footer that every page
shares; where you cannot change that, give the owner the line and say where it
goes. Pass the warning on to the owner word for word.

**Tags of services that need consent.** A tag of a service that needs consent
that stands in the HTML is fetched by the browser before our script can stop
it, and that sends the visitor's IP address to the third party. Change every
such tag by hand, in every page, template and component of the project, with
the service IDs of the draft (step 3). Markup a CMS
or tag manager writes, and markup on a hosted platform, is changed where it is
written. On Next.js, `next/script` and `@next/third-parties` are not changed to
markup (React preloads their files): render them through a `ConsentGate` you
write, as the Next.js reference shows. The plain HTML reference lists tags that
need more (`<noscript>`, `srcset`, a tag in a string of code).

```html
<script type="text/plain" data-okc-service="<id>" data-okc-src="https://…"></script>
<iframe data-okc-service="<id>" data-okc-src="https://…"></iframe>
<img data-okc-service="<id>" data-okc-src="https://…" alt="">
<link rel="stylesheet" data-okc-service="<id>" data-okc-href="https://…">
```

A script's original `type` (`module`) goes in `data-okc-type`; several services
for one tag go space-separated in `data-okc-service`. The runtime releases the
scripts of a service in document order and waits for each synchronous one. A
synchronous script directly followed by an inline script: read the inline
script. If it uses what the script defines,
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
tag still to change.

A changed tag loads only once a published runtime knows its service: when its
service comes from the draft, deploy the changes only once the publish is
live. When a service is renamed or removed in the configuration, its markup
keeps the old id and never loads, so change the id.

**6. Remove old consent tools.** `scan-report.mjs` lists the other cookie
banners it found in `consentToolsFound`. The full `scan --json` response
identifies each finding as `consent-tool-installed:<id>`. Two banners must never show, so the old
tool goes when ours goes live. Propose its removal to the owner and get the
approval (hard rule 1). Then edit by hand, for approved tools only, as your
reference and the
[removal guide](https://okconsent.com/docs/remove-existing-consent-tool/)
say: remove its script and link elements, its own code in inline scripts and
script files, a copy of its files the site hosts once no other file names it,
and its package or plugin. Keep the site's own code: where it is mixed with the
old tool's, change only the tool's lines. Links and buttons wired to the old
tool's settings (`onclick`, `href="javascript:…"`, a documented class) get
`data-okc-open`, so a click opens OKConsent's settings; one that also goes to
another page, submits a form or holds a link gets it only if it should open
the settings instead. WordPress and Google Tag Manager: follow your reference,
after the same approval. Scripts the old tool held back (`type="text/plain"`) keep that type and get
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
service blocking its cookie, storage keys and requests. Exit `2`: the owner approves; run it again. Then change a tag
of the tracker in the project's files to explicit markup (step 5), publish,
deploy, step 7. Tell the owner (step 9): service ID, what it blocks, `evidence`;
provider and purpose are placeholders: until the owner names its company and
purpose, the banner keeps it blocked and does not offer it to visitors, and
after that it waits for consent. Its `facts` (`profiling`, `outsideEea`) are
`unknown`: once it is offered, the banner's first screen says "cannot be ruled
out" about profiles and processing outside the EEA, never "no". Do not set them
to `yes` or `no` unless the vendor's documentation says so; tell the owner.

**9. Report.** Short and factual: platform; site ID; files changed (or
snippet placed where); old consent tools removed, and how the owner approved;
approvals asked, link, decided or still pending; what the banner holds back
until consent as it went live, each service by name with its link on the
Banner page: once the publication is live, read `held` of the REST API's
`GET https://api.okconsent.com/v1/organizations/<organizationId>/sites/<siteId>/waiting`
(`organizationId` and `siteId` from `.okconsent.json`, the key sent from
`$OKCONSENT_API_KEY` in the header and never printed; MCP: `ownerWaits.held`
of `get_findings`), which includes the owner's decisions;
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
| `scripts/site.mjs` | Create or link the site for a domain; prints ID and the line to add |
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
