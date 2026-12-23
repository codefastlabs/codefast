/**
 * Prints the sites whose live deployment is behind this commit, the longest behind first, as `sites=<comma list>` for
 * `$GITHUB_OUTPUT`, and the reason for each on stderr.
 *
 * Vercel holds the commit each site was last deployed from, so a deploy it refused, a cancelled run and a deploy by
 * hand all count for what they did. A site is behind when a change between that commit and this one reaches its build, by the inputs in turbo.jsonc.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { GITHUB_SHA: head, VERCEL_TOKEN: token } = process.env;
const { sites, team } = JSON.parse(readFileSync(new URL("../sites.json", import.meta.url), "utf8"));

if (!head || !token) {
  throw new Error("GITHUB_SHA and VERCEL_TOKEN must be set");
}

/** The newest production deployment of a project that finished: when, and from which commit. */
async function liveDeployment(project) {
  const query = new URLSearchParams({
    limit: "1",
    projectId: project,
    state: "READY",
    target: "production",
    teamId: team,
  });
  const response = await fetch(`https://api.vercel.com/v6/deployments?${query}`, {
    headers: { authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Vercel answered ${response.status} for ${project}`);
  }

  const [deployment] = (await response.json()).deployments;

  return { created: deployment?.created ?? 0, sha: deployment?.meta?.githubCommitSha };
}

function isAncestor(ancestor, commit) {
  return spawnSync("git", ["merge-base", "--is-ancestor", ancestor, commit], { stdio: "ignore" }).status === 0;
}

const affectedSince = new Map();

/** The apps whose build the changes between `base` and this commit reach; sites often share a base, so each is asked once. */
function affectedApps(base) {
  let apps = affectedSince.get(base);

  if (!apps) {
    const query = `query { affectedTasks(base: "${base}", head: "${head}", tasks: ["build"]) { items { package { name } } } }`;
    const { data, errors } = JSON.parse(
      execFileSync("npx", ["turbo", "query", query], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }),
    );

    if (errors?.length > 0 || !data) {
      throw new Error(`Turbo could not compare ${base} with ${head}: ${JSON.stringify(errors)}`);
    }

    apps = new Set(data.affectedTasks.items.map((item) => item.package.name));
    affectedSince.set(base, apps);
  }

  return apps;
}

/** Why a site is behind this commit; undefined when it is not. */
function staleReason(site, sha) {
  if (sha === undefined) {
    return "no deployment names its commit";
  }

  if (sha === head || isAncestor(head, sha)) {
    return undefined;
  }

  if (!isAncestor(sha, head)) {
    return `${sha.slice(0, 9)} is not on this history`;
  }

  return affectedApps(sha).has(`@apps/${site}`) ? `changed since ${sha.slice(0, 9)}` : undefined;
}

const live = await Promise.all(
  Object.entries(sites).map(async ([site, { project }]) => ({ site, ...(await liveDeployment(project)) })),
);
const stale = live
  .toSorted((left, right) => left.created - right.created)
  .flatMap(({ sha, site }) => {
    const reason = staleReason(site, sha);

    console.error(`- ${site}: ${reason ?? "up to date"}`);

    return reason === undefined ? [] : [site];
  });

console.log(`sites=${stale.join(",")}`);
