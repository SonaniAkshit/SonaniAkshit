import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const { username: login } = JSON.parse(await readFile("config.json", "utf8"));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("No GITHUB_TOKEN. Keeping existing data.");
  process.exit(0);
}
async function request(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      "User-Agent": "profile-cards",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw Error("GitHub HTTP " + res.status);
  const { data, errors } = await res.json();
  if (errors?.length) throw Error(errors.map((e) => e.message).join("; "));
  if (!data?.user) throw Error("No user returned");
  return data.user;
}
const langFields = "edges{size node{name}} pageInfo{endCursor hasNextPage}";
const query = `query($login:String!,$after:String){
 user(login:$login){
 followers{totalCount}
 contributionsCollection{
 totalCommitContributions totalPullRequestContributions totalIssueContributions
 contributionCalendar{weeks{contributionDays{date contributionCount}}}
 }
 repositories(first:40,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false,orderBy:{field:NAME,direction:ASC}){
 pageInfo{endCursor hasNextPage}
 nodes{name stargazerCount languages(first:50){${langFields}}}
 }
 }`;
const sizes = new Map();
let stars = 0,
  repos = 0,
  after = null,
  stats;
do {
  const u = await request(query + "}", { login, after });
  const a = u.contributionsCollection;
  stats ??= {
    username: login,
    followers: u.followers.totalCount,
    commits: a.totalCommitContributions,
    prs: a.totalPullRequestContributions,
    issues: a.totalIssueContributions,
    days: a.contributionCalendar.weeks
      .flatMap((w) => w.contributionDays)
      .map((d) => [d.date, d.contributionCount])
      .slice(-365),
  };
  for (const repo of u.repositories.nodes) {
    repos++;
    stars += repo.stargazerCount;
    let batch = repo.languages;
    while (batch) {
      for (const { size, node } of batch.edges)
        sizes.set(node.name, (sizes.get(node.name) || 0) + size);
      if (!batch.pageInfo.hasNextPage) break;
      batch = (
        await request(
          `query($login:String!,$name:String!,$cursor:String!){user(login:$login){repository(name:$name){languages(first:50,after:$cursor){${langFields}}}}}`,
          { login, name: repo.name, cursor: batch.pageInfo.endCursor },
        )
      ).repository.languages;
    }
  }
  const p = u.repositories.pageInfo;
  after = p.hasNextPage ? p.endCursor : null;
} while (after);
if (!stats.days.length) throw Error("Missing calendar");
await mkdir("data", { recursive: true });
await writeFile(
  "data/github.tmp",
  JSON.stringify(
    { ...stats, repos, stars, languages: Object.fromEntries(sizes) },
    null,
    2,
  ),
);
await rename("data/github.tmp", "data/github.json");
console.log("Updated public GitHub data for " + login);
