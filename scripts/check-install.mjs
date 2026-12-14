#!/usr/bin/env node
// Checks that a served page (or an HTML file) carries the site script the way
// it must: once, first in <head>, synchronous. This looks at the delivered
// HTML only; the verification scan (verify-report.mjs) checks behavior.
//
// On the Next.js App Router the order of the HTML cannot be made literal:
// React writes Next's own async chunk scripts into <head> ahead of every child
// of the layout's <head>. There Next's own scripts may precede the tag, and
// whether anything that needs consent runs before the runtime is decided by
// the execution-order check of the verification scan, not by this file.
//
//   node scripts/check-install.mjs <url-or-file> --site <site-id>
import { readFileSync } from "node:fs";
import { isMain, parseArgs, print } from "./product.mjs";

// Elements that may precede the script in <head>: they load nothing.
const HARMLESS = new Set(["meta", "title", "base"]);

/** Opening tags of `<head>` in order, with comments removed. */
export function headTags(html) {
  const stripped = html.replace(/<!--[\s\S]*?-->/g, "");
  const start = /<head(?=[\s>])[^>]*>/i.exec(stripped);
  if (!start) return null;
  const rest = stripped.slice(start.index + start[0].length);
  const end = rest.search(/<\/head\s*>|<body[\s>]/i);
  const head = end === -1 ? rest : rest.slice(0, end);
  const tags = [];
  const pattern = /<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let skipUntil = 0;
  for (let m = pattern.exec(head); m; m = pattern.exec(head)) {
    if (m.index < skipUntil) continue;
    const name = m[1].toLowerCase();
    const tag = { name, attributes: m[2], text: m[0], body: "" };
    tags.push(tag);
    if (name === "script" || name === "style" || name === "noscript") {
      const close = new RegExp(`</${name}\\s*>`, "i").exec(head.slice(m.index));
      if (close) {
        skipUntil = m.index + close.index;
        tag.body = head.slice(m.index + m[0].length, skipUntil);
      }
    }
  }
  return tags;
}

/** The value of attribute `name` in the text between a tag's name and its `>`. */
function attribute(attributes, name) {
  const m = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
    "i",
  ).exec(attributes);
  return m ? (m[1] ?? m[2] ?? m[3]) : undefined;
}

// Next's build output: `/_next/static/`, behind the site's `basePath` if it has
// one (`/docs/_next/static/`). A path prefix, not a host: files from another
// origin (an `assetPrefix` on a CDN) are never "Next's own".
const NEXT_STATIC_PATH = /^(?:\/[^/?#]+)*\/_next\/static\//i;
const NEXT_STATIC_ANYWHERE = /(?:^|\/\/[^/]+)(?:\/[^/?#]+)*\/_next\/static\//i;

/**
 * Whether the page was rendered by the Next.js App Router: the inline payload
 * script that feeds React's flight data (`self.__next_f`), at least one chunk
 * script under `/_next/static/` (behind a `basePath` or on an `assetPrefix`
 * origin too), and no `__NEXT_DATA__` block (the Pages Router always writes
 * one). A page that only has some of these is not one.
 */
export function isNextAppRouter(html) {
  const stripped = html.replace(/<!--[\s\S]*?-->/g, "");
  let payload = false;
  let chunk = false;
  const scripts =
    /<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/script\s*>/gi;
  for (let m = scripts.exec(stripped); m; m = scripts.exec(stripped)) {
    const [, attributes, text] = m;
    if (attribute(attributes, "id") === "__NEXT_DATA__") return false;
    const src = attribute(attributes, "src");
    if (src === undefined) {
      if (/\b__next_f\b/.test(text)) payload = true;
    } else if (NEXT_STATIC_ANYWHERE.test(src)) {
      chunk = true;
    }
  }
  return payload && chunk;
}

/**
 * Same-origin path of Next's build output (`[/basePath]/_next/static/…`). The
 * address is resolved the way the browser does (`/\evil.example/…` is another
 * origin); without a page address only a root-relative path, as written, counts.
 */
function isNextStatic(address, origin) {
  if (address === undefined) return false;
  const base = origin || "https://page.invalid";
  try {
    const url = new URL(address, base);
    return url.origin === base && NEXT_STATIC_PATH.test(url.pathname);
  } catch {
    return false;
  }
}

/** A file named like Next's build output that is not on the page's own origin. */
function isForeignNextStatic(tag, origin) {
  const address =
    tag.name === "script"
      ? attribute(tag.attributes, "src")
      : tag.name === "link"
        ? attribute(tag.attributes, "href")
        : undefined;
  return (
    address !== undefined &&
    NEXT_STATIC_ANYWHERE.test(address) &&
    !isNextStatic(address, origin)
  );
}

/**
 * Next's own scripts and links on an App Router page: chunk scripts, preloads
 * and stylesheets of its build output on the page's own origin, and the inline
 * scripts that carry its runtime and flight payload.
 */
function isNextOwn(tag, origin) {
  if (tag.name === "script") {
    const src = attribute(tag.attributes, "src");
    if (src !== undefined) return isNextStatic(src, origin);
    return /^\s*\(?\s*(?:self\.__next_f|globalThis\[["']TURBOPACK["']\])/.test(
      tag.body,
    );
  }
  if (tag.name === "link") {
    return isNextStatic(attribute(tag.attributes, "href"), origin);
  }
  return false;
}

/**
 * `origin` is the page's origin when it is known (a fetched URL): Next's chunks
 * count as its own on that origin and on a root-relative path. Without it only
 * root-relative paths do.
 */
export function checkInstall(html, siteId, { origin } = {}) {
  const tags = headTags(html);
  if (!tags) {
    return { ok: false, problems: ["The page has no <head>."], found: 0 };
  }
  const appRouter = isNextAppRouter(html);
  const marker = `/s/${siteId}.js`;
  const own = tags
    .map((tag, index) => ({ tag, index }))
    .filter(
      ({ tag }) => tag.name === "script" && tag.attributes.includes(marker),
    );
  const problems = [];
  let nextOwn = 0;
  if (own.length === 0) {
    problems.push(`No <script> for ${marker} in <head>.`);
  } else {
    if (own.length > 1)
      problems.push(`The script appears ${own.length} times.`);
    const { tag, index } = own[0];
    if (/\s(?:async|defer)(?=[\s=>/]|$)/i.test(tag.attributes))
      problems.push("The script has async or defer; it must be synchronous.");
    if (/\stype\s*=\s*["']?module/i.test(tag.attributes))
      problems.push('The script is type="module", which is deferred.');
    const ahead = tags
      .slice(0, index)
      .filter((other) => !HARMLESS.has(other.name));
    const before = appRouter
      ? ahead.filter((other) => !isNextOwn(other, origin))
      : ahead;
    nextOwn = ahead.length - before.length;
    if (before.length > 0)
      problems.push(
        `${before.length} element(s) come before it in <head>: ${before
          .slice(0, 5)
          .map((other) => other.text.slice(0, 80))
          .join(" | ")}`,
      );
    const foreign = appRouter
      ? before.filter((other) => isForeignNextStatic(other, origin))
      : [];
    if (foreign.length > 0)
      problems.push(
        `${foreign.length} of them are Next.js build files from another origin (an assetPrefix on a CDN). They are not accepted as Next's own, because any script can use that path. Judge the install with verify-report.mjs, which decides by what ran before the runtime, or serve Next's files from the site's own origin to have them accepted here.${origin ? "" : " (Without a page address only root-relative paths count as the site's own origin.)"}`,
      );
  }
  return {
    ok: problems.length === 0,
    problems,
    found: own.length,
    nextAppRouter: appRouter,
    ...(appRouter
      ? {
          nextOwn,
          note: "Next.js App Router: Next's own scripts come before the tag and cannot be moved. Whether anything that needs consent runs before the runtime is decided by the execution-order check of the verification scan (verify-report.mjs), which is the decisive one; this check only covers what the HTML shows.",
        }
      : {}),
  };
}

async function main() {
  const { values, positionals } = parseArgs(process.argv.slice(2));
  const [source] = positionals;
  if (!source || !values.site) {
    print(
      {
        ok: false,
        command: "check-install",
        error: {
          code: "usage_error",
          message: "Usage: check-install.mjs <url-or-file> --site <site-id>",
        },
      },
      1,
    );
    return;
  }
  let html;
  let origin;
  try {
    if (/^https?:\/\//i.test(source)) {
      const response = await fetch(source, {
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
        headers: { "user-agent": "okconsent-skill/check-install" },
      });
      html = await response.text();
      origin = new URL(response.url || source).origin;
    } else {
      html = readFileSync(source, "utf8");
    }
  } catch (error) {
    print(
      {
        ok: false,
        command: "check-install",
        error: { code: "fetch_failed", message: error.message },
      },
      1,
    );
    return;
  }
  const result = checkInstall(html, values.site, { origin });
  print(
    { command: "check-install", source, siteId: values.site, ...result },
    result.ok ? 0 : 1,
  );
}

if (isMain(import.meta.url)) {
  await main();
}
