// Loads the sample profiles into one environment.
//
//   node scripts/seed-sample-data.mjs --env local
//   node scripts/seed-sample-data.mjs --env preview
//   node scripts/seed-sample-data.mjs --env production
//
// 1. Creates each sample sign-in user that is missing, with a random password nobody keeps
//    (sample accounts are never signed in to) and a verified @example.com address, so no email is sent.
// 2. Writes seeds/sample-profiles.sql and runs it with `backend seed`. Re-running is safe.
// Uses your AWS CLI credentials for preview and production.

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { generateSampleData, toSeedSql } from "./sample-data.mjs";

const envIndex = process.argv.indexOf("--env");
const env = envIndex > 0 ? process.argv[envIndex + 1] : "";
if (!["local", "preview", "production"].includes(env)) {
  console.error("Usage: node scripts/seed-sample-data.mjs --env local|preview|production");
  process.exit(2);
}
const local = env === "local";
const scope = local ? ["local", "backend"] : ["backend"];
const envArgs = local ? [] : ["--env", env];

function aws(args, input) {
  return new Promise((resolve) => {
    const child = spawn("aws", ["amplifygen3", ...args], { stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (chunk) => { out += chunk; });
    child.stderr.on("data", (chunk) => { out += chunk; });
    child.on("close", (code) => resolve({ code, out }));
    child.stdin.end(input ?? "");
  });
}

const data = generateSampleData();
const people = [...data.referrers, ...data.seekers];

const listed = await aws([...scope, "user", "list", ...envArgs, "--output", "json"]);
let existing = new Set();
try {
  existing = new Set(JSON.parse(listed.out.slice(listed.out.indexOf("{"))).Items.map((u) => u.Email.toLowerCase()));
} catch {
  console.warn("Could not list existing users; creating each one and skipping taken emails.");
}

const missing = people.filter((p) => !existing.has(p.email));
console.log(`${env}: ${people.length - missing.length} sample users exist, creating ${missing.length}.`);
let created = 0;
const failures = [];
async function worker(queue) {
  for (let p = queue.shift(); p; p = queue.shift()) {
    let result;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const password = randomBytes(24).toString("base64url");
      result = await aws([...scope, "user", "create", ...envArgs, "--email", p.email, "--name", p.name, "--email-verified"], password);
      if (result.code === 0 || !/transient|503|throttl|timed out/i.test(result.out)) break;
      await new Promise((done) => setTimeout(done, attempt * 2000));
    }
    if (result.code === 0) created++;
    else if (/already|exists|taken/i.test(result.out)) existing.add(p.email);
    else failures.push(`${p.email}: ${result.out.trim().split("\n").pop()}`);
  }
}
const queue = [...missing];
await Promise.all(Array.from({ length: 6 }, () => worker(queue)));
console.log(`Created ${created} users.`);
if (failures.length) {
  console.error(`${failures.length} users could not be created:\n${failures.slice(0, 10).join("\n")}`);
  process.exit(1);
}

mkdirSync("seeds", { recursive: true });
writeFileSync("seeds/sample-profiles.sql", toSeedSql(data));
const seeded = await aws([...scope, "seed", ...envArgs, "--file", "seeds/sample-profiles.sql"]);
console.log(seeded.out.trim());
process.exit(seeded.code ?? 1);
