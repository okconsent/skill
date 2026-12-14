# Nuxt

Detected by `nuxt` in `package.json` and a `nuxt.config.*`.

## Install

```sh
okconsent init --site <id> --json
```

Adds to `nuxt.config.*`:

```ts
app: {
  head: {
    script: [{ src: "https://…/s/<id>.js", tagPriority: "critical" }],
  },
},
```

`tagPriority: "critical"` makes Nuxt (unhead) put the tag first in `<head>`,
before its own tags. Writes `.okconsent.json`. Safe to run again.

If the config already has an `app` key, `init` exits `1` with `cannot_edit` and
the code: merge `head.script` into the existing `app.head` yourself and keep
`tagPriority: "critical"`.

## Rules for Nuxt

- Do not use `useHead` in a component, a plugin, or `app.vue`; do not use
  `defer`, `async` or `body: true`. Config-level `app.head` is rendered by the
  server.
- A module that injects a script (`@nuxtjs/gtm`, `nuxt-gtag`, a consent module
  such as `nuxt-cookie-control`) is either to be left in place (a tracker the
  platform blocks) or another cookie banner (below).
- `ssr: false` (SPA mode): the head is built in the browser, and the script is
  not in the delivered HTML. `check-install.mjs` will then report it missing.
  Use `nuxt generate`/SSR for the site, or tell the owner that the verification
  scan is what counts.
- Static generation: regenerate and put the change live.

## Other cookie banners

Modules in `nuxt.config.*` (`modules: ["nuxt-cookie-control", …]`), packages in
`package.json`, plugins in `plugins/`. Dependencies are an automatic edit;
module entries, plugins and components are `automatic: false`. All need the
approval to remove the cookie banner first.

## Verify

Put the change live, then `check-install.mjs` and `verify-report.mjs`.
