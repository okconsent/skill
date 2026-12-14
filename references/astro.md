# Astro

Detected by `astro` in `package.json`.

## Install

```sh
okconsent init --site <id> --json
```

Edits every `.astro` file under `src/` that has a `<head>` (layouts and pages),
inserting right after `<head>`:

```astro
<script is:inline src="https://…/s/<id>.js"></script>
```

`is:inline` stops Astro from bundling, deferring or hoisting the script: it
stays exactly where it is, synchronous. Writes `.okconsent.json`. Safe
to run again; a layout added later gets the script on the next run.

## Rules for Astro

- Keep `is:inline`. A plain `<script src>` in `.astro` is processed and turned
  into a deferred module.
- If pages use a shared layout, the layout is the file that should carry it; if
  `init` touched more than one file with a `<head>`, each of those pages is a
  separate HTML document, so that is right. Check that no page renders two
  heads (layout plus page) so the script appears once.
- Output `static` or `server`: rebuild and put the change live. `astro preview` serves the
  build for a local check.
- Islands (React, Vue, Svelte components) that load trackers stay as they are.

## Other cookie banners

Script and link elements in `.astro` files and dependencies in `package.json`
are automatic. Components and imports (`astro-cookieconsent`,
`vanilla-cookieconsent` set-up in a layout) are `automatic: false`. All need
the approval to remove that cookie banner.

## Verify

Build and put the change live (or `astro preview`), then `check-install.mjs` and
`verify-report.mjs`.
