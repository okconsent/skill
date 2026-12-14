# OKConsent agent skill

A skill that lets a coding agent add consent management to a website with
[OKConsent](https://okconsent.com) and prove that it works: it scans the site,
installs one script, removes the old consent tool with the owner's approval
and verifies the result. It follows the [Agent Skills](https://agentskills.io)
format, so it works in Claude Code, Codex, Cursor and OpenCode, and covers
Next.js, Nuxt, SvelteKit, Astro, plain HTML, WordPress, Shopify, Webflow, Wix,
Squarespace, Framer, Ghost, Jimdo and Google Tag Manager.

The skill's scripts and the command line they run need Node.js 20 or later,
network access and an API key that the site's owner creates in the dashboard
(API keys). No login is needed: set the key in the terminal that starts the
agent (paste it, press Enter), and it stays out of files and shell history:

```sh
read -rs OKCONSENT_API_KEY && export OKCONSENT_API_KEY
```

## Install

With the `skills` installer, which needs Node.js 22.20 or later, for this
project (add `-g` to install it for all projects):

```sh
npx skills add okconsent/skill --skill okconsent
```

By hand, also on Node.js 20:

```sh
mkdir -p .agents/skills/okconsent
curl -fsSL https://github.com/okconsent/skill/archive/refs/heads/main.tar.gz | tar -xz --strip-components=1 -C .agents/skills/okconsent
```

Codex, Cursor and OpenCode read `.agents/skills/`; for Claude Code, use
`.claude/skills/okconsent`. For all projects, use the same folder under your
home folder. The [docs](https://okconsent.com/docs/skill/) list each agent's
project folder.

## Use

Ask the agent: *"Add consent management to this site with the okconsent
skill."* Or call it directly: `/okconsent` in Claude Code and Cursor,
`$okconsent` in Codex. The agent asks the owner to approve every publish and
the removal of an existing consent tool.

```
SKILL.md        the flow and the hard rules
references/     one guide per platform, read only for the site's platform
scripts/        small Node.js scripts without dependencies, JSON on stdout
```

The scripts run OKConsent's command line, `@okconsent/cli`; `OKCONSENT_CLI`
sets another command to start it.

## Links

- [Docs](https://okconsent.com/docs/skill/), [changelog](CHANGELOG.md), license: [MIT](LICENSE)
- Security problems: privately, not in an issue, via
  [GitHub](https://github.com/okconsent/skill/security/advisories/new) or `support@okconsent.com`
- Contributing: issues and pull requests are welcome; an accepted one is applied
  in OKConsent's main repository and comes back with the next update.
