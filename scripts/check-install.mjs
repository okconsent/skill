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

// The JavaScript MIME types, compared whole and in any case (the HTML
// standard's list). A script of one of them, of no or an empty type, or a
// module runs as code. Any other type is a data block that runs nothing
// (Nuxt's import map, JSON, a template), so it may precede the script too.
// Same rule as `runsCode` in `@okconsent/schema/install-order`, which this
// file cannot import; a test keeps this list equal to its `JAVASCRIPT_TYPES`.
export const JAVASCRIPT_TYPES = new Set([
  "application/ecmascript",
  "application/javascript",
  "application/x-ecmascript",
  "application/x-javascript",
  "text/ecmascript",
  "text/javascript",
  "text/javascript1.0",
  "text/javascript1.1",
  "text/javascript1.2",
  "text/javascript1.3",
  "text/javascript1.4",
  "text/javascript1.5",
  "text/jscript",
  "text/livescript",
  "text/x-ecmascript",
  "text/x-javascript",
]);

/**
 * Whether the browser runs a script of this type as code: only an absent or
 * exactly empty type is classic as it is; any other is trimmed and must match,
 * so a blank one (" ") runs nothing.
 */
function runsCode(type) {
  if (type === undefined || type === null || type === "") return true;
  const name = type.trim().toLowerCase();
  return name === "module" || JAVASCRIPT_TYPES.has(name);
}

/** Whether an element in <head> may stand before the script. */
function harmless(tag) {
  if (HARMLESS.has(tag.name)) return true;
  if (tag.name !== "script") return false;
  const type = attribute(tag.attributes, "type");
  // A reference left undecoded may still read as a JavaScript type: code.
  return !UNDECODED.test(type ?? "") && !runsCode(type);
}

// Named character references to ASCII punctuation, from the HTML standard's
// table: the only named ones that can change a script's type or a file's
// address. Letters and digits have numeric references only.
const NAMED = {
  Tab: "\t",
  NewLine: "\n",
  excl: "!",
  quot: '"',
  QUOT: '"',
  num: "#",
  dollar: "$",
  percnt: "%",
  amp: "&",
  AMP: "&",
  apos: "'",
  lpar: "(",
  rpar: ")",
  ast: "*",
  midast: "*",
  plus: "+",
  comma: ",",
  period: ".",
  sol: "/",
  colon: ":",
  semi: ";",
  lt: "<",
  LT: "<",
  equals: "=",
  gt: ">",
  GT: ">",
  quest: "?",
  commat: "@",
  lsqb: "[",
  lbrack: "[",
  bsol: "\\",
  rsqb: "]",
  rbrack: "]",
  Hat: "^",
  lowbar: "_",
  UnderBar: "_",
  grave: "`",
  DiacriticalGrave: "`",
  lcub: "{",
  lbrace: "{",
  verbar: "|",
  vert: "|",
  VerticalLine: "|",
  rcub: "}",
  rbrace: "}",
};

// What may still be a character reference after `decode`: one it does not
// know. In an address it changes nothing that matters here (no `/` or `.`).
const UNDECODED = /&[#A-Za-z0-9]/;

/**
 * An attribute's value as the browser reads it: numeric character references
 * (decimal and hex, the semicolon optional) and the named ones in `NAMED`
 * decoded. Any other reference is left as written.
 */
function decode(value) {
  return value.replace(
    /&(?:#[xX]([0-9a-fA-F]+)|#([0-9]+)|([A-Za-z][A-Za-z0-9]*));?/g,
    (whole, hex, decimal, name) => {
      if (name !== undefined) {
        return whole.endsWith(";") && Object.hasOwn(NAMED, name)
          ? NAMED[name]
          : whole;
      }
      const code = Number.parseInt(hex ?? decimal, hex ? 16 : 10);
      return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)
        ? String.fromCodePoint(code)
        : "�";
    },
  );
}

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

// One attribute after another: a quoted value is read whole, so nothing in it
// counts as another attribute (as `attributesOf` in the scanner's page tags).
const ATTRIBUTE =
  /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

/**
 * The value of attribute `name` (lower case) in the text between a tag's name
 * and its `>`, with its character references decoded (`decode`): the first
 * attribute of that name counts, as in the browser; one without a value is "".
 */
function attribute(attributes, name) {
  for (const [, key, ...values] of attributes.matchAll(ATTRIBUTE)) {
    if (key.toLowerCase() === name) {
      return decode(values.find((value) => value !== undefined) ?? "");
    }
  }
  return undefined;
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
    if (
      attribute(tag.attributes, "async") !== undefined ||
      attribute(tag.attributes, "defer") !== undefined
    )
      problems.push("The script has async or defer; it must be synchronous.");
    // Only a classic script: no or an exactly empty type, or a JavaScript type.
    const type = attribute(tag.attributes, "type");
    const kind = type?.trim().toLowerCase();
    if (kind === "module")
      problems.push('The script is type="module", which is deferred.');
    else if (type && !JAVASCRIPT_TYPES.has(kind))
      problems.push(
        `The script has type="${type}", which the browser does not run.`,
      );
    const ahead = tags.slice(0, index).filter((other) => !harmless(other));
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
