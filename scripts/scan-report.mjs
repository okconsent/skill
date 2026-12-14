#!/usr/bin/env node
// Runs the CLI's discovery scan and prints a short report: services found,
// items waiting for an owner's decision, findings, notes. The full output of
// `scan --json` carries every piece of evidence; this keeps what a decision
// needs.
//
//   node scripts/scan-report.mjs --site <site-id> --url <page> [--create-draft] [--timeout 300]
import { isMain, parseArgs, print, runCli } from "./product.mjs";

const finding = (f) => ({
  severity: f.severity,
  kind: f.kind,
  rule: f.rule,
  title: f.title,
  recommendation: f.recommendation,
});

/** One line per pending item: what it is and why it is uncertain. */
const pendingItem = (item) =>
  item.candidate
    ? {
        id: item.id,
        name: item.candidate.name,
        confidence: item.candidate.confidence,
        reasons: item.candidate.reasons,
        example: item.candidate.evidence?.[0]?.value,
      }
    : { id: item.id, kind: item.kind };

/** The CLI's `scan --json` object as a short report. */
export function summarizeScan(json, exitCode) {
  if (!json.ok) {
    return {
      ok: false,
      command: "scan-report",
      exitCode,
      error: json.error,
      next:
        exitCode === 2
          ? "Give the owner the approval link, stop, and run this again once they decided."
          : "Fix the cause in error.message and run this again.",
    };
  }
  const findings = json.findings ?? [];
  const technical = findings.filter((f) => f.kind === "technical");
  const tools = technical
    .filter((f) => f.rule === "consent-tool-installed")
    .map((f) => f.title);
  const unreadable = (json.notes ?? []).filter((note) =>
    /could not (?:read|be observed)/i.test(note),
  );
  const empty =
    (json.proposal?.services ?? []).length === 0 &&
    (json.proposal?.pending ?? []).length === 0;
  return {
    ok: true,
    command: "scan-report",
    scanId: json.scan?.id,
    summary: json.summary,
    services: json.proposal?.services ?? [],
    pending: (json.proposal?.pending ?? []).map(pendingItem),
    findings: findings.map(finding),
    // Services the script holds nothing of: `unheldAdvice` applies to them,
    // not their findings' recommendation.
    ...((json.unheld ?? []).length > 0 && {
      unheld: json.unheld,
      unheldAdvice: json.unheldAdvice,
    }),
    // For the owner, word for word: it points to the notes about the site's
    // services on its overview.
    ...(json.serviceNotesLine && { serviceNotesLine: json.serviceNotesLine }),
    consentToolsFound: tools,
    draft: json.draft,
    notes: json.notes ?? [],
    next:
      unreadable.length > 0 || empty
        ? "Nothing or not everything was read: check the URL (reachable, not behind a login) and scan again before going on."
        : "Summarize services, pending items and consent tools for the owner. Legal assessments are non-binding opinions.",
  };
}

function main() {
  const { values } = parseArgs(process.argv.slice(2), ["create-draft"]);
  if (!values.site || !values.url) {
    print(
      {
        ok: false,
        command: "scan-report",
        error: {
          code: "usage_error",
          message:
            "Usage: scan-report.mjs --site <site-id> --url <page> [--create-draft] [--timeout <s>]",
        },
      },
      1,
    );
    return;
  }
  const args = ["scan", "--site", values.site, "--url", values.url];
  if (values["create-draft"]) args.push("--create-draft");
  if (values.timeout) args.push("--timeout", values.timeout);
  const { exitCode, json } = runCli(args);
  print(summarizeScan(json, exitCode), exitCode);
}

if (isMain(import.meta.url)) {
  main();
}
