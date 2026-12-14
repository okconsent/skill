# Changelog: agent skill

Its version is `metadata.version` in `SKILL.md`.

## 0.1

First release. `SKILL.md` holds the hard rules, the approvals the agent asks
the site's owner for and the nine steps from authentication to the report.
The references guide the agent on 14 platforms, from Next.js and WordPress to
Shopify and Google Tag Manager, and the scripts detect the platform, create
the site, check the installed script and shorten the scan's and the
verification's results. The skill runs OKConsent's command line,
`@okconsent/cli`, on Node.js 20 or later.
