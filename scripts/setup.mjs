#!/usr/bin/env node
/**
 * One-shot project setup: checks prerequisites, writes the .env files from their
 * .env.example templates, installs dependencies and builds the Docker images.
 *
 * Run with: pnpm run setup
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const MIN_NODE_MAJOR = 22;
const FRONTEND_URL = "http://localhost:8080";
const BACKEND_URL = "http://localhost:3000/api/v1";
const DOCS_URL = "http://localhost:3000/api/v1/docs";

// The single Google API key the user is asked for lands in each of these keys.
const API_KEY_VARS = ["GOOGLE_PLACES_API_KEY", "VITE_GOOGLE_MAPS_API_KEY"];
const ENV_TARGETS = [".env", "backend/.env", "frontend/.env"];

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
};
const ok = (msg) => console.log(`${c.green}✔${c.reset} ${msg}`);
const info = (msg) => console.log(`${c.cyan}›${c.reset} ${msg}`);
const warn = (msg) => console.log(`${c.yellow}!${c.reset} ${msg}`);
const step = (msg) => console.log(`\n${c.bold}${msg}${c.reset}`);

function fail(msg, hint) {
  console.error(`\n${c.red}✖ ${msg}${c.reset}`);
  if (hint) console.error(`  ${c.dim}${hint}${c.reset}`);
  process.exit(1);
}

/** Runs a command and captures its output; never throws. */
function capture(cmd, args) {
  const res = spawnSync(cmd, args, { encoding: "utf8", shell: false });
  return {
    okStatus: res.status === 0,
    out: `${res.stdout ?? ""}${res.stderr ?? ""}`.trim(),
  };
}

/** Runs a command with inherited stdio; exits the script if it fails. */
function run(cmd, args, label) {
  info(`${c.dim}$ ${cmd} ${args.join(" ")}${c.reset}`);
  const res = spawnSync(cmd, args, { cwd: ROOT, stdio: "inherit", shell: false });
  if (res.error?.code === "ENOENT") fail(`\`${cmd}\` not found on PATH.`);
  if (res.status !== 0) fail(`${label} failed (exit code ${res.status}).`);
}

function checkPrerequisites() {
  step("Checking prerequisites…");

  const nodeMajor = Number(process.versions.node.split(".")[0]);
  if (Number.isNaN(nodeMajor) || nodeMajor < MIN_NODE_MAJOR) {
    fail(
      `Node.js ${MIN_NODE_MAJOR}+ is required, found v${process.versions.node}.`,
      "Install a newer Node.js from https://nodejs.org or via nvm: nvm install 22",
    );
  }
  ok(`Node.js v${process.versions.node}`);

  const pnpm = capture("pnpm", ["--version"]);
  if (!pnpm.okStatus) {
    fail(
      "pnpm is not available.",
      "Enable it through the Node.js-bundled corepack: corepack enable && corepack prepare pnpm@11.20.0 --activate",
    );
  }
  ok(`pnpm v${pnpm.out}`);

  const compose = capture("docker", ["compose", "version"]);
  if (!compose.okStatus) {
    fail(
      "Docker Compose is not available.",
      "Install Docker Desktop (or the docker-compose-plugin): https://docs.docker.com/get-docker/",
    );
  }
  ok(compose.out.split("\n")[0]);

  // `docker compose build` needs a running daemon, so check it now rather than
  // failing several minutes into the script.
  if (!capture("docker", ["info"]).okStatus) {
    fail(
      "The Docker daemon is not running.",
      "Start Docker Desktop and run `pnpm run setup` again.",
    );
  }
  ok("Docker daemon is running");
}

/** Reads `KEY=value` pairs from an env file, ignoring comments and blank lines. */
function readEnvFile(path) {
  const vars = {};
  if (!existsSync(path)) return vars;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*([\w.]+)\s*=\s*(.*)$/);
    if (match) vars[match[1]] = match[2].trim();
  }
  return vars;
}

const mask = (key) => (key.length > 12 ? `${key.slice(0, 6)}…${key.slice(-4)}` : "****");

/** Finds an API key already present in any of the .env files, if any. */
function findExistingKey() {
  for (const target of ENV_TARGETS) {
    const vars = readEnvFile(join(ROOT, target));
    for (const name of API_KEY_VARS) {
      if (vars[name]) return vars[name];
    }
  }
  return null;
}

async function promptForApiKey() {
  step("Google API key");

  const fromEnv = process.env.GOOGLE_API_KEY?.trim();
  if (fromEnv) {
    ok(`Using GOOGLE_API_KEY from the environment (${mask(fromEnv)})`);
    return fromEnv;
  }

  const existing = findExistingKey();
  if (!process.stdin.isTTY) {
    if (existing) {
      warn(`Not a TTY — reusing the key already in your .env files (${mask(existing)}).`);
      return existing;
    }
    fail(
      "No TTY available to prompt for the Google API key.",
      "Re-run interactively, or set it up front: GOOGLE_API_KEY=… pnpm run setup",
    );
  }

  console.log(
    `${c.dim}Used for the Places API (backend) and the Maps JavaScript API (frontend).${c.reset}`,
  );
  console.log(`${c.dim}Create one at https://console.cloud.google.com/apis/credentials${c.reset}`);

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    while (true) {
      const suffix = existing ? ` [${mask(existing)}]` : "";
      const answer = (await rl.question(`\nGoogle API key${suffix}: `)).trim();
      const key = answer || existing;

      if (!key) {
        warn("An API key is required.");
        continue;
      }
      if (!/^AIza[\w-]{20,}$/.test(key)) {
        const confirm = (
          await rl.question(
            `${c.yellow}!${c.reset} That does not look like a Google API key (they start with "AIza"). Use it anyway? [y/N] `,
          )
        ).trim();
        if (!/^y(es)?$/i.test(confirm)) continue;
      }
      return key;
    }
  } finally {
    rl.close();
  }
}

/** Renders a .env from its .env.example sibling, substituting the API key. */
function renderEnv(examplePath, apiKey) {
  return readFileSync(examplePath, "utf8")
    .split("\n")
    .map((line) => {
      const match = line.match(/^\s*([\w.]+)\s*=/);
      return match && API_KEY_VARS.includes(match[1]) ? `${match[1]}=${apiKey}` : line;
    })
    .join("\n");
}

async function writeEnvFiles(apiKey) {
  step("Writing .env files…");

  const existingTargets = ENV_TARGETS.filter((t) => existsSync(join(ROOT, t)));
  let overwrite = true;

  if (existingTargets.length > 0 && process.stdin.isTTY) {
    warn(`These files already exist: ${existingTargets.join(", ")}`);
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = (await rl.question("Overwrite them? [y/N] ")).trim();
      overwrite = /^y(es)?$/i.test(answer);
    } finally {
      rl.close();
    }
  }

  for (const target of ENV_TARGETS) {
    const path = join(ROOT, target);
    const examplePath = `${path}.example`;

    if (!existsSync(examplePath)) {
      fail(`Missing template ${relative(ROOT, examplePath)}.`);
    }
    if (existsSync(path) && !overwrite) {
      info(`${c.dim}kept ${target}${c.reset}`);
      continue;
    }
    writeFileSync(path, renderEnv(examplePath, apiKey));
    ok(`wrote ${target}`);
  }
}

async function main() {
  console.log(`${c.bold}\nNearBite — project setup${c.reset}`);

  checkPrerequisites();

  const apiKey = await promptForApiKey();
  await writeEnvFiles(apiKey);

  step("Installing dependencies…");
  run("pnpm", ["install", "--frozen-lockfile"], "pnpm install --frozen-lockfile");

  step("Building Docker images… (this can take a few minutes)");
  run("docker", ["compose", "build"], "docker compose build");

  console.log(`\n${c.green}${c.bold}Setup complete.${c.reset}\n`);
  console.log(`Start the stack with:\n\n  ${c.bold}docker compose up${c.reset}\n`);
  console.log("Then open:\n");
  console.log(`  Frontend   ${c.cyan}${FRONTEND_URL}${c.reset}`);
  console.log(`  Backend    ${c.cyan}${BACKEND_URL}${c.reset}`);
  console.log(`  API docs   ${c.cyan}${DOCS_URL}${c.reset}\n`);
  console.log(`${c.dim}Stop it again with \`docker compose down\`.${c.reset}`);
}

main().catch((err) => fail(err.message));
