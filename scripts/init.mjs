#!/usr/bin/env node
/**
 * Personalizes the boilerplate: renames the project, keeps only the apps you
 * pick, and removes itself when done. Run once, right after copying the
 * starter: `pnpm run init` (or `node scripts/init.mjs`).
 */
import { execSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, extname, basename } from "node:path";
import { createInterface } from "node:readline/promises";

const ROOT = join(import.meta.dirname, "..");
const APPS = ["api", "web", "web-admin", "blog", "mobile"];
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".turbo",
  ".next",
  ".expo",
  ".wrangler",
  "dist",
  "build",
  "android",
  "ios",
]);
const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".jsonc",
  ".md",
  ".yaml",
  ".yml",
  ".css",
  ".html",
  ".astro",
  ".mdx",
  ".po",
  ".sql",
  ".example",
  ".toml",
]);
const SKIP_FILES = new Set(["pnpm-lock.yaml", "init.mjs"]);

const NAME_PATTERN = /^[a-z][a-z0-9-]*$/;

const parseApps = (answer) => {
  if (answer === "all" || answer === "") return [...APPS];
  const picked = answer.split(",").map((app) => app.trim()).filter(Boolean);
  const unknown = picked.filter((app) => !APPS.includes(app));
  if (unknown.length > 0 || picked.length === 0) return null;
  return picked;
};

// Non-interactive mode for agents and CI:
//   node scripts/init.mjs --name tokokita --apps api,web,mobile
const readFlags = () => {
  const args = process.argv.slice(2);
  const flags = {};
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--name") flags.name = args[++i];
    else if (args[i] === "--apps") flags.apps = args[++i];
  }
  if (flags.name !== undefined && !NAME_PATTERN.test(flags.name)) {
    console.error(`Invalid --name "${flags.name}": use kebab-case.`);
    process.exit(1);
  }
  if (flags.apps !== undefined) {
    const picked = parseApps(flags.apps);
    if (!picked) {
      console.error(`Invalid --apps "${flags.apps}": pick from ${APPS.join(", ")} or "all".`);
      process.exit(1);
    }
    flags.apps = picked;
  }
  return flags;
};

// An async line iterator works the same for a person typing and for piped
// answers (`printf "name\napi,web\n" | node scripts/init.mjs`), where
// readline's promise-based question() never settles once stdin closes.
const rl = createInterface({ input: process.stdin, output: process.stdout });
const lines = rl[Symbol.asyncIterator]();

const ask = async (prompt) => {
  process.stdout.write(prompt);
  const { value, done } = await lines.next();
  if (done) {
    console.error("\nNo more input. Answer the prompts or pipe both answers.");
    process.exit(1);
  }
  return value.trim();
};

const askName = async () => {
  for (;;) {
    const answer = await ask("Project name (kebab-case): ");
    if (NAME_PATTERN.test(answer)) return answer;
    console.log("Use lowercase letters, digits, and dashes, starting with a letter.");
  }
};

const askApps = async () => {
  console.log(`\nApps available: ${APPS.join(", ")}`);
  for (;;) {
    const answer = await ask("Apps to keep (comma-separated, or 'all'): ");
    const picked = parseApps(answer);
    if (picked) return picked;
    console.log(`Unknown app(s) in "${answer}". Pick from: ${APPS.join(", ")}`);
  }
};

const titleCase = (name) =>
  name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const walk = (dir, files = []) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stats = statSync(path);
    if (stats.isDirectory()) {
      if (!SKIP_DIRS.has(entry)) walk(path, files);
    } else if (
      TEXT_EXTENSIONS.has(extname(entry)) &&
      !SKIP_FILES.has(basename(path))
    ) {
      files.push(path);
    }
  }
  return files;
};

const flags = readFlags();
const name = flags.name ?? (await askName());
const apps = flags.apps ?? (await askApps());
rl.close();

const title = titleCase(name);
const packageSafe = name.replaceAll("-", ""); // for bundle ids like com.example.<name>

// 1. Remove the apps that were not picked.
for (const app of APPS) {
  if (apps.includes(app)) continue;
  rmSync(join(ROOT, "apps", app), { recursive: true, force: true });
  console.log(`Removed apps/${app}`);
}

// 2. Prune root scripts that point at removed apps.
const rootPackagePath = join(ROOT, "package.json");
const rootPackage = JSON.parse(readFileSync(rootPackagePath, "utf8"));
for (const script of Object.keys(rootPackage.scripts)) {
  const target = APPS.find(
    (app) =>
      script === `dev:${app}` ||
      script.startsWith(`dev:${app}:`) ||
      script.startsWith(`deploy:${app}:`),
  );
  if (target && !apps.includes(target)) delete rootPackage.scripts[script];
}
delete rootPackage.scripts.init;
// The npx entry point belongs to the starter, not to the new project.
delete rootPackage.bin;
writeFileSync(rootPackagePath, `${JSON.stringify(rootPackage, null, 2)}\n`);

// 3. Rename the project everywhere: scope, worker names, app names, docs.
const replacements = [
  [/@starter\//g, `@${name}/`],
  [/com\.example\.starter/g, `com.example.${packageSafe}`],
  [/\bstarter-monorepo\b/g, name],
  [/\bstarter\b/g, name],
  [/\bStarter\b/g, title],
];
for (const file of walk(ROOT)) {
  const before = readFileSync(file, "utf8");
  let after = before;
  for (const [pattern, replacement] of replacements) {
    after = after.replace(pattern, replacement);
  }
  if (after !== before) writeFileSync(file, after);
}

// 4. Rename the skill folders so skill names follow the project.
const skillsDir = join(ROOT, ".claude", "skills");
if (existsSync(skillsDir)) {
  for (const entry of readdirSync(skillsDir)) {
    if (entry.startsWith("starter-")) {
      renameSync(
        join(skillsDir, entry),
        join(skillsDir, entry.replace("starter-", `${name}-`)),
      );
    }
  }
}

// 5. Remove the starter's own tooling.
rmSync(join(ROOT, "scripts", "init.mjs"), { force: true });
rmSync(join(ROOT, "scripts", "create.mjs"), { force: true });
try {
  if (readdirSync(join(ROOT, "scripts")).length === 0) {
    rmSync(join(ROOT, "scripts"), { recursive: true, force: true });
  }
} catch {
  // scripts/ already gone
}

console.log(`\nDone. Project renamed to "${name}" with apps: ${apps.join(", ")}.`);
console.log("\nNext steps:");
console.log("  pnpm install");
if (apps.includes("api")) {
  console.log("  cp apps/api/.env.example apps/api/.env   # fill in the database URL");
  console.log("  cd apps/api && pnpm run db:generate && pnpm run db:migrate");
}
console.log("  pnpm run dev");
try {
  execSync("git rev-parse --is-inside-work-tree", { cwd: ROOT, stdio: "ignore" });
} catch {
  console.log("  git init && git add -A && git commit -m 'chore: bootstrap from starter'");
}
