# SvelteKit

Detected by `@sveltejs/kit` in `package.json` and `src/app.html`.

## Install

```sh
okconsent init --site <id> --json
```

Inserts `<script src="…/s/<id>.js"></script>` right after `<head>` in
`src/app.html`, before `%sveltekit.head%` and anything else. Writes
`.okconsent.json`. Safe to run again.

## Rules for SvelteKit

- Only `src/app.html` is the `<head>` of every page. Not `<svelte:head>` in
  `+layout.svelte`: its content lands at `%sveltekit.head%`, after everything
  above it in `app.html`.
- No `async`, `defer`, `type="module"`.
- Prerendered and SSR output both pick up `app.html`; with `ssr = false` the
  shell is still `app.html`, so the script is in the delivered HTML either way.
- Analytics set up in `app.html` or `+layout.svelte` (Umami, PostHog, GA) stay;
  the platform blocks them until consent if the configuration says so.

## Other cookie banners

Script elements in `src/app.html` and dependencies in `package.json` are
automatic. Imports and components under `src/` (a banner component in
`+layout.svelte`, `CookieConsent.run(...)`) are `automatic: false`: remove them
by hand after the approval to remove that cookie banner. `npm remove <name>` for the lockfile.

## Verify

Build, put the change live, then `check-install.mjs` and `verify-report.mjs`. Scans
reach only public addresses, so `npm run preview` on your machine cannot be
checked: use a staging or preview deployment that is reachable from the internet.
