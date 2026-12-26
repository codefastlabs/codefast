/**
 * Builds sites from the commit checked out and deploys them prebuilt to the production domains of their Vercel projects,
 * one at a time in the order given, each built just before it deploys.
 *
 * Vercel limits how many deployments the account creates in a day and makes room again little by little. The first site
 * it refuses for that limit ends the run: the sites after it would be refused too, and a runner is not held to wait.
 * stale-sites.mjs finds the sites left on a later run. Any other failure costs only its own site.
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";

const { GITHUB_STEP_SUMMARY: summary, REQUESTED: requested, STALE: stale, VERCEL_TOKEN: token } = process.env;
const { sites: known, team } = JSON.parse(readFileSync(new URL("../sites.json", import.meta.url), "utf8"));
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

const DAILY_LIMIT = "api-deployments-free-per-day";

if (!token) {
  throw new Error("VERCEL_TOKEN must be set");
}

/** The sites a run by hand named, or else those stale-sites.mjs found behind. */
function sitesToDeploy() {
  const sites = (requested || stale || "")
    .split(",")
    .map((site) => site.trim())
    .filter(Boolean);
  const unknown = sites.filter((site) => !Object.hasOwn(known, site));

  if (sites.length === 0) {
    throw new Error("No site reached this script");
  }

  if (unknown.length > 0) {
    throw new Error(`Not in .github/sites.json: ${unknown.join(", ")}`);
  }

  return [...new Set(sites)];
}

/** Runs a command, shows its output as it comes and returns it with the exit code. */
function run(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";

    for (const [source, sink] of [
      [child.stdout, process.stdout],
      [child.stderr, process.stderr],
    ]) {
      source.setEncoding("utf8");
      source.on("data", (chunk) => {
        output += chunk;
        sink.write(chunk);
      });
    }

    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ code, output });
    });
  });
}

/** Builds, deploys and checks one site: `live`, `refused` for the daily limit, or what failed. */
async function deploy(site) {
  const { project, url } = known[site];
  const env = {
    ...process.env,
    VERCEL_ORG_ID: team,
    VERCEL_PROJECT_ID: project,
    // The build runs without the Vercel token: a variable set to undefined does not reach the child.
    VERCEL_TOKEN: undefined,
    // A package site's GitHub links point at the commit it was built from.
    VITE_RELEASE_REF: commit,
  };

  // `--force`: the shell reads every package's version and tag dates, which are not inputs of a cached build.
  const build = await run("pnpm", ["turbo", "run", "build", `--filter=@apps/${site}`, "--force"], { env });

  if (build.code !== 0) {
    return "the build failed";
  }

  // `--archive=tgz`: the team's plan allows 5,000 uploaded files a day across every project, and a build has up to
  // 2,200 files, many of them new on each commit; an archive uploads as a few parts.
  const upload = await run(
    "pnpm",
    ["dlx", "vercel@64.7.0", "deploy", "--prebuilt", "--archive=tgz", "--prod", "--yes", "--token", token],
    { cwd: `apps/${site}`, env },
  );

  if (upload.code !== 0) {
    return upload.output.includes(DAILY_LIMIT) ? "refused" : "the deploy failed";
  }

  // Vercel calls a deployment ready once its files are up; only a request shows that the site answers.
  const request = "--fail --silent --show-error --location --retry 5 --retry-all-errors --output /dev/null";
  const check = await run("curl", [...request.split(" "), url], { env });

  return check.code === 0 ? "live" : "the site does not answer";
}

function report(site, outcome) {
  console.log(`${site}: ${outcome}`);

  if (summary) {
    appendFileSync(summary, `- ${site}: ${outcome}\n`);
  }
}

const sites = sitesToDeploy();

for (const [index, site] of sites.entries()) {
  console.log(`Deploying ${site} (${index + 1} of ${sites.length})`);

  const outcome = await deploy(site);

  if (outcome === "refused") {
    const left = sites.slice(index);

    for (const waiting of left) {
      report(waiting, "left for a later run");
    }

    console.log(`::warning::Vercel's daily limit is reached; not deployed: ${left.join(", ")}`);

    // A site named by hand may be up to date, and then no later run would find it.
    if (requested) {
      process.exitCode = 1;
    }

    break;
  }

  report(site, outcome);

  if (outcome !== "live") {
    console.log(`::error::${site}: ${outcome}`);
    process.exitCode = 1;
  }
}
