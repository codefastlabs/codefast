/**
 * Prints when the sites next deploy, as `deploy-at=<Unix seconds>` for `$GITHUB_OUTPUT`, and the hour in words on stderr.
 *
 * Vercel limits how many deployments the account creates in a day. A site deploys at most once at each hour, so the
 * hours times the sites in sites.json must stay under that limit, with room for runs by hand and the account's other
 * projects.
 */
const DEPLOY_HOURS = [7, 9, 11, 13, 15, 17, 19, 21, 23];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// The hours are Vietnam's, which keeps this offset all year.
const UTC_OFFSET = 7 * HOUR;

const now = Date.now();
const midnight = Math.floor((now + UTC_OFFSET) / DAY) * DAY - UTC_OFFSET;
const hour = [...DEPLOY_HOURS, DEPLOY_HOURS[0] + 24].find((candidate) => midnight + candidate * HOUR > now);

console.error(`Sites behind \`main\` deploy at ${hour % 24}:00 in Vietnam.\n`);
console.log(`deploy-at=${(midnight + hour * HOUR) / 1000}`);
