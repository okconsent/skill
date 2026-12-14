#!/usr/bin/env node
// Detects the platform of a project directory and/or a live page and names the
// reference to read. Prints one JSON object; changes nothing.
//
//   node scripts/detect-platform.mjs [path] [--url https://your-own-site]
//
// Use --url only for the owner's own site: hosted platforms (Shopify, Webflow,
// Wix, Squarespace, Framer, Ghost, Jimdo, WordPress) have no code to look at.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { isMain, PROJECT_FILE, parseArgs, print } from "./product.mjs";

const REFERENCES = {
  nextjs: "references/nextjs.md",
  nuxt: "references/nuxt.md",
  sveltekit: "references/sveltekit.md",
  astro: "references/astro.md",
  html: "references/html.md",
  wordpress: "references/wordpress.md",
  shopify: "references/shopify.md",
  webflow: "references/webflow.md",
  wix: "references/wix.md",
  squarespace: "references/squarespace.md",
  framer: "references/framer.md",
  ghost: "references/ghost.md",
  jimdo: "references/jimdo.md",
  gtm: "references/google-tag-manager.md",
};
const CODE_BASED = new Set(["nextjs", "nuxt", "sveltekit", "astro", "html"]);

const SKIP = new Set([
  "node_modules",
  "vendor",
  "dist",
  "build",
  "out",
  ".next",
  ".nuxt",
  ".svelte-kit",
  ".astro",
  ".git",
]);
const SOURCE = /\.(html?|astro|vue|svelte|[cm]?[jt]sx?|php|liquid|twig|erb)$/i;
const GTM =
  /googletagmanager\.com\/(?:gtm\.js|ns\.html)|['"`]GTM-[A-Z0-9]{4,}['"`]/;

const read = (path, limit = 200_000) => {
  try {
    return readFileSync(path, "utf8").slice(0, limit);
  } catch {
    return "";
  }
};
const isDir = (path) => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

/** Up to `max` source files below `root` (relative paths), skipping build output. */
function sourceFiles(root, max = 400) {
  const found = [];
  const visit = (dir) => {
    if (found.length >= max) return;
    let entries = [];
    try {
      entries = readdirSync(join(root, dir), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (found.length >= max) return;
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!SKIP.has(entry.name) && !entry.name.startsWith(".")) visit(path);
      } else if (SOURCE.test(entry.name)) {
        found.push(path);
      }
    }
  };
  visit("");
  return found;
}

function dependencies(root) {
  try {
    const manifest = JSON.parse(read(join(root, "package.json")));
    return new Set([
      ...Object.keys(manifest.dependencies ?? {}),
      ...Object.keys(manifest.devDependencies ?? {}),
    ]);
  } catch {
    return new Set();
  }
}

/** Platforms the project directory points to, best match first, with the evidence. */
export function detectProject(root) {
  const deps = dependencies(root);
  const files = sourceFiles(root);
  const matches = [];
  const add = (platform, evidence) => matches.push({ platform, evidence });

  if (deps.has("next")) add("nextjs", "package.json depends on next");
  if (deps.has("nuxt")) add("nuxt", "package.json depends on nuxt");
  if (deps.has("@sveltejs/kit"))
    add("sveltekit", "package.json depends on @sveltejs/kit");
  if (deps.has("astro")) add("astro", "package.json depends on astro");

  const wordpress = [
    "wp-config.php",
    "wp-content",
    "wp-includes",
    "web/app/plugins",
  ].filter((path) => existsSync(join(root, path)));
  const theme = /^\s*Theme Name:/m.test(read(join(root, "style.css"), 4000));
  if (wordpress.length > 0 || theme) {
    add(
      "wordpress",
      `found ${[...wordpress, theme ? "style.css (theme)" : ""].filter(Boolean).join(", ")}`,
    );
  }

  const shopify = [
    "layout/theme.liquid",
    "config/settings_schema.json",
    "shopify.theme.toml",
    "shopify.app.toml",
  ].filter((path) => existsSync(join(root, path)));
  if (shopify.length > 0) add("shopify", `found ${shopify.join(", ")}`);

  const html = files.filter((file) => /\.html?$/i.test(file));
  const webflow = html.find((file) =>
    /\sdata-wf-(?:site|page)=/.test(read(join(root, file), 20_000)),
  );
  if (webflow) add("webflow", `${webflow} has data-wf-site (Webflow export)`);

  if (
    existsSync(join(root, "wix.config.json")) ||
    [...deps].some((name) => name.startsWith("@wix/"))
  ) {
    add(
      "wix",
      "wix.config.json or @wix/* dependency (Velo or Wix CLI project)",
    );
  }

  // A Ghost theme: `default.hbs` and an `engines.ghost` entry in package.json.
  try {
    const manifest = JSON.parse(read(join(root, "package.json")));
    if (existsSync(join(root, "default.hbs")) && manifest?.engines?.ghost) {
      add(
        "ghost",
        "default.hbs and engines.ghost in package.json (Ghost theme)",
      );
    }
  } catch {
    // no manifest
  }

  if (html.length > 0 && matches.length === 0) {
    add("html", `${html.length} HTML file(s), no framework or platform found`);
  } else if (
    matches.length === 0 &&
    files.some((file) => /\.(php|twig|erb|liquid)$/i.test(file))
  ) {
    add("html", "server templates with a <head> (php, twig, erb, liquid)");
  }

  const gtmFiles = files.filter((file) => GTM.test(read(join(root, file))));
  let link = null;
  try {
    link = JSON.parse(read(join(root, PROJECT_FILE), 10_000));
  } catch {
    // no project file yet
  }
  return {
    matches,
    gtm: { found: gtmFiles.length > 0, files: gtmFiles.slice(0, 10) },
    projectLink: link && typeof link.siteId === "string" ? link : null,
  };
}

/** Platforms a served page points to. `html` is the page, `headers` a plain object. */
export function detectPage(html, headers = {}) {
  const matches = [];
  const add = (platform, evidence) => matches.push({ platform, evidence });
  if (
    /\/wp-(?:content|includes)\//.test(html) ||
    /generator" content="WordPress/i.test(html)
  )
    add("wordpress", "page loads /wp-content/ or /wp-includes/");
  if (/cdn\.shopify\.com|Shopify\.theme/.test(html))
    add("shopify", "page loads cdn.shopify.com");
  if (/\sdata-wf-(?:site|page)=|generator" content="Webflow/i.test(html))
    add("webflow", "page has data-wf-site or a Webflow generator tag");
  if (
    /static\.parastorage\.com|wixstatic\.com/.test(html) ||
    headers["x-wix-request-id"]
  )
    add("wix", "page loads Wix static assets");
  if (/static1\.squarespace\.com|generator" content="Squarespace/i.test(html))
    add("squarespace", "page loads Squarespace assets");
  if (/framerusercontent\.com|generator" content="Framer/i.test(html))
    add("framer", "page loads Framer assets");
  if (/generator" content="Ghost/i.test(html))
    add("ghost", "page has a Ghost generator tag");
  // Jimdo Creator's own bundles at the root of its asset host, or the Website
  // Builder's host; Jimdo's font host serves both and counts for neither.
  if (
    /\/\/assets\.jimstatic\.com\/[\w-]+\.(?:js|css)\.[0-9a-f]+\.(?:js|css)\b/.test(
      html,
    ) ||
    /\/\/static-assets\.jimstatic\.com\//.test(html)
  )
    add("jimdo", "page loads Jimdo Creator's or the Website Builder's assets");
  if (/\/_next\//.test(html)) add("nextjs", "page loads /_next/");
  if (/\/_nuxt\//.test(html)) add("nuxt", "page loads /_nuxt/");
  if (/\/_app\/immutable\//.test(html))
    add("sveltekit", "page loads /_app/immutable/");
  if (/\/_astro\/|generator" content="Astro/i.test(html))
    add("astro", "page loads /_astro/");
  return { matches, gtm: { found: GTM.test(html), files: [] } };
}

async function fetchPage(url) {
  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(15_000),
    headers: { "user-agent": "okconsent-skill/detect-platform" },
  });
  const html = (await response.text()).slice(0, 2_000_000);
  return { html, headers: Object.fromEntries(response.headers) };
}

/** Combines what the directory and the page say into the one result. */
export function summarize(project, page) {
  const matches = [...(project?.matches ?? []), ...(page?.matches ?? [])];
  const seen = new Set();
  const unique = matches.filter(
    ({ platform }) => !seen.has(platform) && seen.add(platform),
  );
  const platform = unique[0]?.platform ?? "unknown";
  return {
    ok: true,
    command: "detect-platform",
    platform,
    reference: REFERENCES[platform] ?? REFERENCES.html,
    // Code-based platforms need the repository; a page alone can only name them.
    codeBased:
      CODE_BASED.has(platform) &&
      Boolean(project?.matches.some((m) => m.platform === platform)),
    evidence: unique.map(
      ({ platform: name, evidence }) => `${name}: ${evidence}`,
    ),
    alternatives: unique.slice(1).map(({ platform: name }) => name),
    signals: {
      googleTagManager: {
        found: Boolean(project?.gtm.found || page?.gtm.found),
        files: project?.gtm.files ?? [],
        reference: REFERENCES.gtm,
      },
      projectLink: project?.projectLink ?? null,
    },
    note:
      platform === "unknown"
        ? "Nothing recognised. Ask the owner which platform the site runs on; references/html.md works for any page whose <head> you can edit."
        : undefined,
  };
}

async function main() {
  const { values, positionals } = parseArgs(process.argv.slice(2));
  const root = positionals[0];
  const url = values.url;
  if (!root && !url) {
    print(
      {
        ok: false,
        command: "detect-platform",
        error: {
          code: "usage_error",
          message: "Pass a project path, --url <page>, or both.",
        },
      },
      1,
    );
    return;
  }
  try {
    const project = root && isDir(root) ? detectProject(root) : undefined;
    if (root && !project) throw new Error(`${root} is not a directory.`);
    let page;
    if (url) {
      const fetched = await fetchPage(url);
      page = detectPage(fetched.html, fetched.headers);
    }
    print(summarize(project, page));
  } catch (error) {
    print(
      {
        ok: false,
        command: "detect-platform",
        error: { code: "detect_failed", message: error.message },
      },
      1,
    );
  }
}

if (isMain(import.meta.url)) {
  await main();
}
