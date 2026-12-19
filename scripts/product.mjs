// The one place for the product and CLI names. Everything in scripts/ reads
// them from here. The prose in
// SKILL.md and references/ says "okconsent" and "the CLI".
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PRODUCT = "okconsent";

/** How to start the CLI. Override with OKCONSENT_CLI (split on spaces). */
export const CLI_COMMAND =
  process.env.OKCONSENT_CLI ?? "npx --yes @okconsent/cli@0.3.0";

export const PROJECT_FILE = `.${PRODUCT}.json`;

/**
 * The install source of snippets this skill prints (`?src=skill`): one value
 * of the install sources the platform knows, which a test compares.
 */
export const INSTALL_SOURCE = "skill";

/** The script address with the install source of the skill. */
export const withInstallSource = (url) =>
  `${url}${url.includes("?") ? "&" : "?"}src=${INSTALL_SOURCE}`;

/**
 * True when the module at `moduleUrl` is the script being run. Compares real
 * paths: a skill installed through a symlink (`.claude/skills` pointing at
 * `.agents/skills`, `/tmp` on macOS) has a different path in `argv[1]`.
 */
export function isMain(moduleUrl) {
  if (!process.argv[1]) return false;
  try {
    return (
      realpathSync(process.argv[1]) === realpathSync(fileURLToPath(moduleUrl))
    );
  } catch {
    return false;
  }
}

/** Prints one JSON object on stdout and sets the exit code. */
export function print(result, exitCode = 0) {
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exitCode = exitCode;
}

/** Plain `--name value` and `--flag` parsing; the rest are positionals. */
export function parseArgs(argv, booleans = []) {
  const values = {};
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const name = arg.slice(2);
      values[name] = booleans.includes(name) ? true : argv[++i];
    } else {
      positionals.push(arg);
    }
  }
  return { values, positionals };
}

/**
 * Runs the CLI with `--json` and returns `{ exitCode, json }`. `json` is the
 * object the CLI printed, or an error object when it printed none (CLI missing,
 * crashed, or not JSON).
 */
export function runCli(args, options = {}) {
  const [file, ...prefix] = CLI_COMMAND.split(/\s+/).filter(Boolean);
  const run = spawnSync(file, [...prefix, ...args, "--json"], {
    encoding: "utf8",
    cwd: options.cwd,
    maxBuffer: 64 * 1024 * 1024,
    shell: process.platform === "win32",
  });
  const exitCode = run.status ?? 1;
  try {
    return { exitCode, json: JSON.parse(run.stdout) };
  } catch {
    return {
      exitCode: exitCode || 1,
      json: {
        ok: false,
        error: {
          code: "cli_unavailable",
          message: `The CLI (${CLI_COMMAND}) printed no JSON. ${(run.error?.message ?? run.stderr ?? "").trim().slice(0, 500)}`,
          details: null,
        },
      },
    };
  }
}
