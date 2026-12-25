/**
 * Builds sites from the commit checked out and deploys them prebuilt to the production domains of their Vercel projects,
 * one at a time in the order given, each built just before it deploys.
 *
 * Vercel limits how many deployments the account creates in a day and makes room again little by little. The first site
 * it refuses for that limit ends the run: the sites after it would be refused too, and a runner is not held to wait.
 * stale-sites.mjs finds the sites left on a later run. Any other failure costs only its own site.
 */
import { spawn } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";

const {
  GITHUB_EVENT_NAME: event,
  GITHUB_STEP_SUMMARY: summary,
  PUBLISHED: published,
  REQUESTED: requested,
  VERCEL_TOKEN: token,
} = process.env;
const { sites: known, team } = JSON.parse(readFileSync(new URL("../sites.json", import.meta.url), "utf8"));

const DAILY_LIMIT = "api-deployments-free-per-day";

if (!token) {
  throw new Error("VERCEL_TOKEN must be set");
}

/**
 * The sites named, or else the site of each stable package just published and then the hub, whose cards show every
 * package's version; a prerelease changes no site.
 */
function sitesToDeploy() {
  if (requested) {
    const sites = requested
      .split(",")
      .map((site) => site.trim())
      .filter(Boolean);
    const unknown = sites.filter((site) => !Object.hasOwn(known, site));

    if (unknown.length > 0) {
      throw new Error(`Not in .github/sites.json: ${unknown.join(", ")}`);
    }

    return [...new Set(sites)];
  }

  if (!published) {
    throw new Error("Neither sites nor published-packages reached this script");
  }

  const released = JSON.parse(published)
    .filter(({ version }) => !version.includes("-"))
    .map(({ name }) => name.replace(/^@codefast\//, ""));

  return released.length > 0 ? [...released.filter((site) => Object.hasOwn(known, site)), "hub"] : [];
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
  // The build runs without the Vercel token: a variable set to undefined does not reach the child.
  const env = { ...process.env, VERCEL_ORG_ID: team, VERCEL_PROJECT_ID: project, VERCEL_TOKEN: undefined };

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

    // A run by hand may name a site that is up to date, which no later run would find.
    if (event === "workflow_dispatch") {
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
