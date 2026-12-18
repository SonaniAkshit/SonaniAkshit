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
const {id:author} = await request("query($login:String!){user(login:$login){id}}",{login});
const recent = new Map();
const projects = [];
const query = `query($login:String!,$after:String,$author:ID!){
 user(login:$login){
 followers{totalCount}
 contributionsCollection{
 totalCommitContributions totalPullRequestContributions totalIssueContributions
 contributionCalendar{weeks{contributionDays{date contributionCount}}}
 }
 repositories(first:15,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false,orderBy:{field:NAME,direction:ASC}){
 pageInfo{endCursor hasNextPage}
 nodes{
   name description stargazerCount pushedAt isArchived primaryLanguage{name}
   repositoryTopics(first:3){nodes{topic{name}}}
   defaultBranchRef{
     name target{... on Commit{
       history(first:5,author:{id:$author}){
         nodes{oid messageHeadline committedDate author{user{login}}}
       }
     }}
   }
   languages(first:50){${langFields}}
 }
 }
 }}`;
const sizes = new Map();
let stars = 0,
  repos = 0,
  after = null,
  stats;
do {
  const u = await request(query, { login, after, author });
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
    const ref = repo.defaultBranchRef;
    for(const item of ref?.target?.history?.nodes ?? []){
      if(item.author?.user?.login?.toLowerCase() !== login.toLowerCase()) continue;
      if(!recent.has(item.oid)) recent.set(item.oid, {
        oid:item.oid, date:item.committedDate, message:item.messageHeadline,
        repo:repo.name, branch:ref.name
      });
    }
    if(ref && !repo.isArchived && repo.name.toLowerCase() !== login.toLowerCase()){
      projects.push({name:repo.name, description:repo.description, pushedAt:repo.pushedAt,
        language:repo.primaryLanguage?.name, stars:repo.stargazerCount,
        topics:repo.repositoryTopics.nodes.map(n=>n.topic.name)});
    }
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
const log = [...recent.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,5);
projects.sort((a,b)=>Date.parse(b.pushedAt)-Date.parse(a.pushedAt));
await mkdir("data", { recursive: true });
await writeFile(
  "data/github.tmp",
  JSON.stringify(
    { ...stats, log, projects:projects.slice(0,4), repos, stars, languages: Object.fromEntries(sizes) },
    null,
    2,
  ),
);
await rename("data/github.tmp", "data/github.json");
console.log("Updated public GitHub data for " + login);
