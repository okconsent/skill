# Changelog: agent skill

Its version is `metadata.version` in `SKILL.md`.

## 0.2.3

- In a setup the agent runs (the site created with its key, or handed to it
  in the dashboard), `publish` asks for no approval: it goes live, or answers
  `owner_decisions_pending` with the owner's links. The agent sends those
  once: where only details wait, it says that saving them completes the
  owner's part; where decisions wait, it adds a line on the „Banner
  bereitstellen“ button. The skill runs `@okconsent/cli@0.3.0`, whose
  `publish` waits for the owner by itself, up to 90 seconds per run; the agent
  runs the command in `error.details.next` again until the banner is live. The
  report names the held services as they went live, read from `…/waiting`.
- `scripts/site.mjs` no longer takes `--name`: a new site is named by its first domain.

## 0.2.2

- `check-install.mjs` no longer lists a script element that runs no code as
  standing before the tag: an import map (which Nuxt always puts first in
  `<head>`), JSON, speculation rules or a script held back as `text/plain`.
  The banner script and the verification scan take the same scripts.
- `check-install.mjs` reads attributes as the browser does: character
  references decoded (`text&#47;javascript` is a JavaScript type), and only a
  tag's own attributes, not words inside another one's value. So an encoded
  or hidden address is no longer taken for one of Next.js's own files, and the
  tag passes only without a type or with a JavaScript type, not as
  `module-shim` or any other type the browser does not run.
- The Google Tag Manager reference says that a German court has ruled that
  GTM itself needs consent, as the dashboard and the check say.
- The Shopify, Webflow and Wix references no longer announce an app of their
  own: the code goes into the theme or the site's custom code.
- The WordPress reference says that the OKConsent plugin is in review at
  WordPress.org and that until it is listed the script goes in by hand. The
  manual install only prints the script, so scripts and embeds that need
  consent get their explicit markup through PHP filters
  (`script_loader_tag`, `embed_oembed_html`) or by hand where they are
  written.
- The Framer reference no longer announces a plugin: there is none, and the
  code goes into the project's Custom Code.
- The Ghost reference no longer announces an integration: there is none, and
  the code goes into Ghost's Code Injection.
- The verify step of every reference shows `verify-report.mjs` with
  `--site <id>`, which the script requires.
- The references say that our script holds a tracker or an embed only where
  the site's configuration has its service, and that the scan proposes the
  services it saw.

## 0.2.1

The skill now runs a fixed version of the command-line tool, `@okconsent/cli@0.2.0`.

## 0.2

The agent now makes the changes to the site itself: it adds the script line
the CLI prints, changes the tags of services that need consent and removes
another cookie banner by hand once the owner approved. The CLI only talks to
OKConsent's API.

## 0.1

First release. `SKILL.md` holds the hard rules, the approvals the agent asks
the site's owner for and the nine steps from authentication to the report.
The references guide the agent on 14 platforms, from Next.js and WordPress to
Shopify and Google Tag Manager, and the scripts detect the platform, create
the site, check the installed script and shorten the scan's and the
verification's results. The skill runs OKConsent's command line,
`@okconsent/cli`, on Node.js 20 or later.
