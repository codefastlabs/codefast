/**
 * Prints the sites whose live deployment is behind this commit, the longest behind first, as `sites=<comma list>` for
 * `$GITHUB_OUTPUT`, and the reason for each on stderr.
 *
 * Vercel holds the commit each site was last deployed from, so a deploy it refused, a cancelled run and a deploy by
 * hand all count for what they did. A site is behind when a change between that commit and this one reaches its build,
 * by the inputs in turbo.jsonc, or when its package was released after that deployment: the site dates a release from
 * its tag, which no input holds. The hub shows every package's version, so any package's release counts for it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { VERCEL_TOKEN: token } = process.env;
// Not GITHUB_SHA: main is checked out as it is now, and can be ahead of the commit that started the run.
const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const { sites, team } = JSON.parse(readFileSync(new URL("../sites.json", import.meta.url), "utf8"));

if (!token) {
  throw new Error("VERCEL_TOKEN must be set");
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

/** The apps whose build the changes since `base` reach; sites often share a base, so Turbo is asked once for each. */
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

/** The newest stable release tag of the site's package, or of any for the hub, made after `created`, in milliseconds. */
function releaseSince(site, created) {
  const tags = execFileSync(
    "git",
    [
      "for-each-ref",
      "--sort=-creatordate",
      "--format=%(creatordate:unix) %(refname:short)",
      `refs/tags/@codefast/${site === "hub" ? "*" : site}@*`,
    ],
    { encoding: "utf8" },
  );

  for (const line of tags.split("\n").filter(Boolean)) {
    const [seconds, tag] = line.split(" ");
    const version = tag.slice(tag.lastIndexOf("@") + 1);

    if (!version.includes("-")) {
      return Number(seconds) * 1000 > created ? tag : undefined;
    }
  }

  return undefined;
}

/** Why a site is behind this commit; undefined when it is not. */
function staleReason({ created, sha, site }) {
  if (sha === undefined) {
    return "no deployment names its commit";
  }

  const release = releaseSince(site, created);

  if (release !== undefined) {
    return `${release} was released since`;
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
  .flatMap(({ created, sha, site }) => {
    const reason = staleReason({ created, sha, site });

    console.error(`- ${site}: ${reason ?? "up to date"}`);

    return reason === undefined ? [] : [site];
  });

console.log(`sites=${stale.join(",")}`);
