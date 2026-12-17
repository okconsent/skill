# Next.js

Detected by `next` in `package.json`.

## Install

```sh
okconsent init --site <id> --json
```

Links the site, writes `.okconsent.json` (commit it; no secrets) and prints
the line to add. Put it in yourself, as a plain
`<script src="…/s/<id>.js?src=cli" />`:

- **App router** (`app/layout.*` or `src/app/layout.*`): the first child of
  `<head>` in the root layout (add `<head>` after `<html>` if there is none).
- **Pages router**: the same in `pages/_document.*` (`src/pages`), using
  `<Head>` from `next/document`; create the file if missing.
- **Both routers** (an app router layout and real routes under `pages/`, not
  only API routes): the layout and `pages/_document.*`, because each router
  renders its pages with its own document.

Show `git diff`. With the MCP server instead, the code comes from the tool
`get_install_snippet`. Trackers that the site loads with `next/script` and a
`src` or with `@next/third-parties` need a `ConsentGate`, which you write
([below](#rules-for-nextjs)).

## Rules for Next.js

- Use a plain `<script src>` in the **root** layout or `_document`. Not
  `next/script`: its strategies load after hydration or reorder, and
  `beforeInteractive` is not guaranteed to be first.
- Not in a client component, a nested layout, or `useEffect`: the script must
  be in the server-rendered HTML.
- No `async`, `defer`, `type="module"`.
- **App router: Next's own scripts come before the tag in the HTML, and that is
  expected.** React writes Next's async chunk scripts into `<head>` ahead of
  every child of the layout's `<head>`, and in Chromium they can run before the
  tag. Do not try to fix it: not by moving the tag, `next/script`
  (`beforeInteractive` renders later), `instrumentation-client` or a script that
  injects the tag. What must hold is that nothing that needs consent runs, sets a
  cookie or storage key, or sends a request before our script has started
  (Next's own files may). `check-install.mjs` accepts Next's files ahead of the
  tag on an app router page and says so; `verify` is the decisive check and
  judges exactly that (`report.runtime.executionOrder`). A tracker's script, or an
  inline script that writes a cookie or storage key, placed above the tag in the
  layout's `<head>` fails it. Moving a raw `<script async src>` into `<body>`
  does not help: React hoists it into `<head>`, ahead of our tag. The check also
  fails if a tracker ran before our script started, if code inserted a script
  for it or reads it with `fetch` or `import()` first, if a real `<script>` for
  it stands ahead of the tag, and for any request to a third-party host of a
  service that needs consent, a preload React wrote included.
- **Render trackers through a `ConsentGate`.** `next/script` with a `src` (the
  default strategy) and every `@next/third-parties` component make React write a
  `<link rel="preload" as="script">` for the file into `<head>`, ahead of our
  tag. The browser fetches it before consent, which hands the visitor's IP
  address to the third party, and nothing our script does can stop a request
  that starts before it does. (The tracker's script itself runs after hydration,
  when our script holds it until consent; the preload is the leak.) What React does not
  render it does not preload: `ConsentGate` is a client component that renders
  its children only once `window.okconsent.has(service)` is true. `verify`
  fails an install that skips it (`runtime-installed-first`,
  `no-activity-before-consent`, `no-activity-after-reject`; a preload to the
  site's own host stays information).
  - Write `use-consent.js` and `consent-gate.js` (below) next to the root layout
    (`app/` or `src/app/`; in TypeScript `.ts` and `.tsx`, the gate's props
    typed `{ service: string; children: ReactNode }`). Then wrap, with the
    import, every `<Script src="https://…">`, `<GoogleTagManager>` and
    `<GoogleAnalytics>` (`@next/third-parties/google`) that belongs to a service
    needing consent, in the draft else the published configuration. Use the
    service IDs and `requiresConsent` values from the actual draft. If
    `draft.created` is `false`, the scan left an existing draft unchanged: do
    not assume its services match the proposal (SKILL.md, step 3, says how to
    read them). Leave the Pages Router alone: it writes no preload.
  - Keep the project's own files. A `useConsent` of another banner (one that
    does not read `window.okconsent`), or a `ConsentGate` that takes no
    `service` prop or is a default export, is not ours: name ours
    `okconsent-gate` and `use-okconsent` instead. A `useConsent` for our script
    and a `ConsentGate` with a `service` prop, anywhere in the project, can be
    used as they are.
  - Wrap `<Script>` with no `strategy`, `afterInteractive` or `lazyOnload`, also
    one whose `src` is built at render time or that has a `key` prop. Do not
    wrap `beforeInteractive` or `worker`: Next puts those into the HTML the
    server sends, so a gate that renders them after consent would never run
    them. Use the default strategy inside the gate, or remove the tag.
  - Server layouts and pages stay server components; they pass the tracker to the
    gate as children. Use the service's id (`google-analytics-4`), not a
    category, and spell it exactly: an unknown id is never allowed, so the
    tracker never loads. The gate adds the id it waits for to
    `window.__okconsentAwaited` (nothing else reads it), so `verify` fails
    `accepted-services-work` for a gate that never opens and names an id that is
    neither a service nor a category, with the nearest service id. Keep those
    lines in a gate you change. If the service ID can change while the
    component stays mounted, use `<ConsentGate key={serviceId} service={serviceId}>`
    so the new service starts blocked.
  - Do not gate iframes and embeds: our script already keeps them request-free
    (explicit markup), and a gate would remove the placeholder it shows.
  - An inline `<Script id="…">{code}</Script>` whose code creates the element
    makes no request before consent (our script holds the element). Gate it too
    if the code should not run until consent.
  - `strategy="lazyOnload"` renders no preload, so a plain `<Script src>` with it
    is request-free without the gate. Only a fallback: it does not exist for
    `@next/third-parties`, it relies on a detail of Next's implementation, and
    the tracker starts after the page loaded. Wrap it all the same: in a gate it
    is rendered, and loaded, only after consent.

`use-consent.js`:

```js
"use client";

import { useEffect, useState } from "react";

/** True once the visitor allowed `name` (a category or a service ID). */
export function useConsent(name) {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const consent = window.okconsent;
    if (!consent) return;
    setAllowed(consent.has(name));
    return consent.on("change", () => setAllowed(consent.has(name)));
  }, [name]);
  return allowed;
}
```

`consent-gate.js`:

```js
"use client";

import { useEffect } from "react";
import { useConsent } from "./use-consent";

/**
 * Renders its children only while the visitor allowed `service` (a service ID
 * or a category). Put every tracker that needs consent inside it: nothing is
 * rendered before consent, so React writes no preload for it either.
 */
export function ConsentGate({ service, children }) {
  const allowed = useConsent(service);
  // Notes what this gate waits for in window.__okconsentAwaited, where
  // `okconsent verify` finds a gate that never opens (a mistyped service
  // ID). Nothing else reads it.
  useEffect(() => {
    const awaited =
      window.__okconsentAwaited || (window.__okconsentAwaited = []);
    if (!awaited.includes(service)) awaited.push(service);
  }, [service]);
  return allowed ? <>{children}</> : null;
}
```

Using it:

```jsx
import Script from "next/script";
import { GoogleAnalytics, GoogleTagManager } from "@next/third-parties/google";
import { ConsentGate } from "./consent-gate";

// In a layout or page (a server component):
<ConsentGate service="google-analytics-4">
  <Script src="https://www.googletagmanager.com/gtag/js?id=G-XXXX" />
</ConsentGate>
<ConsentGate service="google-tag-manager">
  <GoogleTagManager gtmId="GTM-XXXX" />
</ConsentGate>
<ConsentGate service="google-analytics-4">
  <GoogleAnalytics gaId="G-XXXX" />
</ConsentGate>
```
- Next's files count as its own only on the page's own origin, behind the
  site's `basePath` if it has one (`/docs/_next/static/…`). With an
  `assetPrefix` on a CDN, `check-install.mjs` does not accept them ahead of the
  tag and says so; judge that install with `verify-report.mjs`, which decides by
  what ran before our script.
- Optional, and only a refinement: serve the file yourself (`public/`) and add
  `preload("/okconsent.js", { as: "script", fetchPriority: "high" })`
  from `react-dom` in the root layout. It lets Chromium run the tag first when
  the file arrives at once; it narrows the race and does not close it.
- The pages router keeps the order of the HTML (the tag first in `<Head>`).
- Static export (`output: "export"`) works the same; rebuild and put the change live.
- `@next/third-parties` `GoogleTagManager`, `<Script>` tags for GA, Meta Pixel
  or similar stay where they are, inside a `ConsentGate`; the platform's
  configuration also holds back what runs. Do not turn them into raw `<script>`
  tags in `<head>`, and do not move them into our script's way.

## Other cookie banners

Typical in Next.js: an npm package (`react-cookie-consent`, `vanilla-cookieconsent`,
`@cookie-script/…`), a `<Script>` in the layout, or a component that renders a
banner. After the approval to remove that cookie banner, remove the
dependency, the script element, the imports and the component by hand, then
run the package manager (`npm remove <name>`) to refresh the lockfile.

## Verify

Put the change live (a preview deployment works if it is public), then `check-install.mjs`
on the page and `verify-report.mjs --site <id> --url https://<host>/`. A page behind a login or an A/B middleware
that rewrites `<head>` needs the public URL. On the app router a passing
`check-install.mjs` only means the tag is there once and synchronous; the
`verify` result decides.
