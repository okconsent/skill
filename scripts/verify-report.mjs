#!/usr/bin/env node
// Runs the CLI's verification scan and prints a short report: the verdict, the
// problems and warnings, and what to do next. The CLI decides (exit 0 passed,
// 1 failed, 2 approval required); this only shortens its output.
//
//   node scripts/verify-report.mjs --site <site-id> --url <page> [--timeout 300]
import { isMain, parseArgs, print, runCli } from "./product.mjs";

const brief = (finding) => ({
  id: finding.id,
  title: finding.title,
  detail: finding.detail,
  recommendation: finding.recommendation,
});

/** An unknown tracker without the evidence behind it: what to add, and why. */
const trackerBrief = (tracker) => ({
  id: tracker.id,
  confidence: tracker.confidence,
  category: tracker.category,
  cookies: tracker.cookies,
  storageKeys: tracker.storageKeys,
  hosts: (tracker.origins ?? []).map((origin) => new URL(origin).host),
  evidence: tracker.evidence,
  add: tracker.add,
});

/** The CLI's `verify --json` object as a short report. */
export function summarizeVerify(json, exitCode) {
  if (!json.ok && !json.findings) {
    const approval = exitCode === 2;
    return {
      ok: false,
      command: "verify-report",
      passed: false,
      exitCode,
      error: json.error,
      next: approval
        ? "Give the owner the approval link, stop, and run this again once they decided."
        : "Fix the cause in error.message and run this again. Do not report the install as verified.",
    };
  }
  const findings = json.findings ?? [];
  const technical = findings.filter((f) => f.kind === "technical");
  const problems = technical.filter((f) => f.severity === "problem").map(brief);
  const warnings = technical.filter((f) => f.severity === "warning").map(brief);
  const otherBanner = technical
    .filter((f) => f.rule === "consent-tool-installed")
    .map((f) => f.title);
  // Only a confirmed tracker is acted on; a suspected one is a warning above.
  const trackers = (json.trackers ?? [])
    .filter((tracker) => tracker.confidence === "confirmed")
    .map(trackerBrief);
  const base = json.passed
    ? otherBanner.length > 0
      ? "Passed, but another consent tool is still on the page: remove it by hand once the owner approved its removal, deploy, verify again."
      : "Passed. Report the result, the warnings below if any, and that legal assessments are non-binding opinions."
    : "Fix the problems, deploy, and run this again. After three rounds without progress stop and report the open problems.";
  // Services the script holds nothing of: their fix is a change to the site's
  // code, not their problems' recommendation to add them to the configuration.
  const unheld = json.unheld ?? [];
  const afterUnheld =
    unheld.length > 0
      ? `Services in \`unheld\`: follow \`unheldAdvice\`, not their problems' recommendation. ${base}`
      : base;
  const next =
    trackers.length > 0
      ? `Unknown trackers: run the \`add\` command of each entry in \`trackers\` (exit 2: give the owner the approval link, stop, run it again after), then change the tracker's tags in the site's files to explicit markup, publish, deploy and verify again, and tell the owner what was added (SKILL.md, "Unknown trackers"). Do not read the page's scripts to find out more. ${afterUnheld}`
      : afterUnheld;
  return {
    ok: true,
    command: "verify-report",
    passed: Boolean(json.passed),
    exitCode,
    url: json.url,
    technical: json.summary?.technical,
    legalAssessments: json.summary?.legalAssessments,
    problems,
    warnings,
    ...(unheld.length > 0 && { unheld, unheldAdvice: json.unheldAdvice }),
    // For the owner, word for word: it points to the notes about the site's
    // services on its overview.
    ...(json.serviceNotesLine && { serviceNotesLine: json.serviceNotesLine }),
    ...(trackers.length > 0 && { trackers }),
    otherConsentTools: otherBanner,
    notes: json.notes ?? [],
    next,
  };
}

function main() {
  const { values } = parseArgs(process.argv.slice(2));
  if (!values.site || !values.url) {
    print(
      {
        ok: false,
        command: "verify-report",
        error: {
          code: "usage_error",
          message:
            "Usage: verify-report.mjs --site <site-id> --url <page> [--timeout <s>]",
        },
      },
      1,
    );
    return;
  }
  const args = ["verify", "--site", values.site, "--url", values.url];
  if (values.timeout) args.push("--timeout", values.timeout);
  const { exitCode, json } = runCli(args);
  print(summarizeVerify(json, exitCode), exitCode);
}

if (isMain(import.meta.url)) {
  main();
}
