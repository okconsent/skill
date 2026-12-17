# Astro

Detected by `astro` in `package.json`.

## Install

```sh
okconsent init --site <id> --json
```

Links the site, writes `.okconsent.json` and prints the line to add. Put it
right after `<head>` in every `.astro` file under `src/` that has a `<head>`
(layouts and pages), with `is:inline`:

```astro
<script is:inline src="https://…/s/<id>.js?src=cli"></script>
```

`is:inline` stops Astro from bundling, deferring or hoisting the script: it
stays exactly where it is, synchronous. A layout added later needs it too.

## Rules for Astro

- Keep `is:inline`. A plain `<script src>` in `.astro` is processed and turned
  into a deferred module.
- If pages use a shared layout, the layout is the file that should carry it;
  each other file with a `<head>` is a separate HTML document and carries it
  too. Check that no page renders two heads (layout plus page) so the script
  appears once.
- Output `static` or `server`: rebuild and put the change live. `astro preview` serves the
  build for a local check.
- Islands (React, Vue, Svelte components) that load trackers stay as they are:
  our script holds back a script they add after it where the configuration has
  a service whose rule matches its address. An inline script without `src`
  needs the explicit markup.

## Other cookie banners

Script and link elements in `.astro` files, dependencies in `package.json`,
components and imports (`astro-cookieconsent`, `vanilla-cookieconsent` set-up
in a layout): remove them by hand, after the approval to remove that cookie
banner.

## Verify

Build and put the change live, then `check-install.mjs` and
`verify-report.mjs --site <id> --url https://<host>/`. `astro preview` on your machine is enough for
`check-install.mjs` only: scans reach only public addresses, so verify a
staging or live address that is reachable from the internet.
