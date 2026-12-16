# Changelog: agent skill

Its version is `metadata.version` in `SKILL.md`.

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
