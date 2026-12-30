#!/usr/bin/env node
/**
 * Scaffolds a new project from this starter into a target directory:
 *
 *   npx github:fathisiddiqi/starter-monorepo my-app --apps api,web,mobile
 *   npx github:fathisiddiqi/starter-monorepo my-app            # interactive picks
 *
 * It copies the template (the very package npx downloaded — no second clone,
 * falling back to `git clone` when run outside the package), drops anything
 * generated, then hands over to scripts/init.mjs for renaming and app picking.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const REPO = "fathisiddiqi/starter-monorepo";
const TEMPLATE_ROOT = join(import.meta.dirname, "..");
const COPY_EXCLUDES = new Set([
  ".git",
  "node_modules",
  ".turbo",
  ".expo",
  ".wrangler",
  ".next",
  ".astro",
  ".vinext",
  ".cloudflare",
  "dist",
  "build",
]);

const args = process.argv.slice(2);
const targetArg = args.find((arg) => !arg.startsWith("--"));
if (!targetArg) {
  console.error("Usage: create-starter-monorepo <directory> [--name <name>] [--apps api,web,...]");
  process.exit(1);
}
const target = resolve(process.cwd(), targetArg);
if (existsSync(target) && readdirSync(target).length > 0) {
  console.error(`Target directory ${target} exists and is not empty.`);
  process.exit(1);
}

// Default the project name to the directory name when no --name was given.
const initArgs = args.filter((arg) => arg !== targetArg);
if (!initArgs.includes("--name")) {
  const guessed = basename(target)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (/^[a-z][a-z0-9-]*$/.test(guessed)) initArgs.push("--name", guessed);
}

// 1. Materialize the template.
if (existsSync(join(TEMPLATE_ROOT, "pnpm-workspace.yaml"))) {
  // We are running from inside the downloaded template (npx github:...).
  console.log(`Copying template into ${target}...`);
  // Local env files must never travel into a new project. (The npx path is
  // already safe — npm pack honors .gitignore — this guards the local copy.)
  const isLocalEnv = (file) => file.startsWith(".env") && file !== ".env.example";
  cpSync(TEMPLATE_ROOT, target, {
    recursive: true,
    filter: (source) => {
      const file = basename(source);
      return !COPY_EXCLUDES.has(file) && !isLocalEnv(file) && file !== ".DS_Store";
    },
  });
} else {
  console.log(`Cloning ${REPO} into ${target}...`);
  execFileSync("git", ["clone", "--depth", "1", `https://github.com/${REPO}.git`, target], {
    stdio: "inherit",
  });
}
rmSync(join(target, ".git"), { recursive: true, force: true });

// 2. Personalize (rename + pick apps). Inherit stdio so prompts still work.
const init = spawnSync(process.execPath, [join(target, "scripts", "init.mjs"), ...initArgs], {
  cwd: target,
  stdio: "inherit",
});
process.exit(init.status ?? 0);
