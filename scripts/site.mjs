#!/usr/bin/env node
// Creates the site for a domain, or links the existing one, and prints its ID
// and the install snippet, the line the agent adds to `<head>` itself. Runs
// the CLI's `init`: the site is created or linked and `.okconsent.json` is
// written in the current directory (so later commands find the site); no page
// is read or changed. `--no-install` keeps a CLI older than 0.2.0 from editing
// pages. Run it in step 3 of the flow, so the scan runs before anything is
// installed, and in the project directory: that is where the project file
// goes, and where an existing one is found.
//
//   node scripts/site.mjs --domain example.com [--name "Example"]
import { join } from "node:path";
import {
  INSTALL_SOURCE,
  isMain,
  PROJECT_FILE,
  parseArgs,
  print,
  runCli,
  withInstallSource,
} from "./product.mjs";

export function createSite({ domain, name }) {
  const args = [
    "init",
    "--no-install",
    "--domain",
    domain,
    "--source",
    INSTALL_SOURCE,
  ];
  if (name) args.push("--name", name);
  const { exitCode, json } = runCli(args);
  if (!json.ok) return { exitCode, result: { ...json, command: "site" } };
  // `init` already refuses a site that lacks the domain; an older CLI, or a
  // project file written by hand, must not slip a wrong site through.
  const wanted = domain.toLowerCase();
  if (!json.site.domains.map((d) => d.toLowerCase()).includes(wanted)) {
    const projectFile = join(process.cwd(), PROJECT_FILE);
    return {
      exitCode: 1,
      result: {
        ok: false,
        command: "site",
        error: {
          code: "domain_mismatch",
          message: `${projectFile} links site ${json.site.id}, which serves ${json.site.domains.join(", ") || "no domain"}, not ${domain}. Delete that file (or pass the right project directory) and run this again, or use --site <id> of the site for ${domain} with the CLI.`,
          details: { siteId: json.site.id, domains: json.site.domains },
        },
      },
    };
  }
  return {
    exitCode: 0,
    result: {
      ok: true,
      command: "site",
      siteId: json.site.id,
      created: json.site.created,
      domains: json.site.domains,
      status: json.site.status,
      scriptUrl: json.scriptUrl,
      snippet: `<script src="${withInstallSource(json.scriptUrl)}"></script>`,
      placement:
        "First element in <head>, synchronous: no async, defer or type=module. The URL answers only after the first publish.",
      // The banner shows no floating button: the footer link every page needs.
      ...(json.footerLinkWarning && {
        footerLinkWarning: json.footerLinkWarning,
      }),
    },
  };
}

function main() {
  const { values } = parseArgs(process.argv.slice(2));
  if (!values.domain) {
    print(
      {
        ok: false,
        command: "site",
        error: {
          code: "usage_error",
          message: "Pass --domain <hostname>, for example example.com.",
        },
      },
      1,
    );
    return;
  }
  const { exitCode, result } = createSite(values);
  print(result, exitCode);
}

if (isMain(import.meta.url)) {
  main();
}
