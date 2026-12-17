# Nuxt

Detected by `nuxt` in `package.json` and a `nuxt.config.*`.

## Install

```sh
okconsent init --site <id> --json
```

Links the site, writes `.okconsent.json` and prints the line to add. In Nuxt,
add its address to `nuxt.config.*`:

```ts
app: {
  head: {
    script: [{ src: "https://…/s/<id>.js?src=cli", tagPriority: "critical" }],
  },
},
```

`tagPriority: "critical"` makes Nuxt (unhead) put the tag before its own
scripts. Nuxt may still put `<meta>` tags and its import map (a data block that
runs no code) before it; that is fine, and `check-install.mjs` and `verify`
accept them. Check the served HTML: no script that runs code stands before
ours.

If the config already has an `app` key, merge `head.script` into the existing
`app.head` and keep `tagPriority: "critical"`.

## Rules for Nuxt

- Do not use `useHead` in a component, a plugin, or `app.vue`; do not use
  `defer`, `async` or `body: true`. Config-level `app.head` is rendered by the
  server.
- A module that injects a script (`@nuxtjs/gtm`, `nuxt-gtag`, a consent module
  such as `nuxt-cookie-control`) is either a tracker, left in place (our script
  holds back what it loads where the configuration has its service), or
  another cookie banner (below).
- `ssr: false` (SPA mode): the head is built in the browser, and the script is
  not in the delivered HTML. `check-install.mjs` will then report it missing.
  Use `nuxt generate`/SSR for the site, or tell the owner that the verification
  scan is what counts.
- Static generation: regenerate and put the change live.

## Other cookie banners

Modules in `nuxt.config.*` (`modules: ["nuxt-cookie-control", …]`), packages in
`package.json`, plugins in `plugins/`. Remove the module entries, plugins,
components and dependencies by hand, after the approval to remove the cookie
banner.

## Verify

Put the change live, then `check-install.mjs` and
`verify-report.mjs --site <id> --url https://<host>/`.
