// Builds index.json (what `dkit setup list` and the website's marketplace read) from setups/<author>/<id>.json:
//   likes and reviews  from the setup's discussion (category "Setups"), opened here if it doesn't exist yet
//   createdAt          when the file was first added (git history)
//   featured           listed in featured.json, which the maintainers edit
//   languages          from its tools and stacks
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [owner, name] = process.env.REPO.split("/");
const token = process.env.GH_TOKEN;
const CATEGORY = "Setups";
const REVIEWS_SHOWN = 3;
const LANGUAGE = { node: "JavaScript", bun: "JavaScript", python: "Python", go: "Go", flutter: "Flutter" };

async function gql(query, variables = {}) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data;
}

const DISCUSSION = `title url reactions(content: THUMBS_UP) { totalCount }
  comments(last: ${REVIEWS_SHOWN}) { totalCount nodes { author { login } bodyText url createdAt } }`;

const { repository } = await gql(`query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    id
    discussionCategories(first: 50) { nodes { id name } }
    discussions(first: 100, orderBy: {field: CREATED_AT, direction: DESC}) { nodes { category { name } ${DISCUSSION} } }
  }
}`, { owner, name });
const category = repository.discussionCategories.nodes.find((c) => c.name === CATEGORY);
if (!category) throw new Error(`Create a discussion category called "${CATEGORY}" first.`);
const discussions = new Map(
  repository.discussions.nodes.filter((d) => d.category.name === CATEGORY).map((d) => [d.title.toLowerCase(), d]),
);

const featured = new Set(existsSync("featured.json") ? JSON.parse(readFileSync("featured.json", "utf8")).map((s) => s.toLowerCase()) : []);
const firstAdded = (file) =>
  execFileSync("git", ["log", "--diff-filter=A", "--follow", "--format=%cI", "--", file], { encoding: "utf8" }).trim().split("\n").pop()
  || new Date().toISOString();

const setups = [];
for (const author of readdirSync("setups", { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  for (const file of readdirSync(path.join("setups", author)).filter((f) => f.endsWith(".json")).sort()) {
    const rel = path.join("setups", author, file);
    const s = JSON.parse(readFileSync(rel, "utf8"));
    const key = `${author}/${s.id}`;
    let d = discussions.get(key);
    if (!d) {
      const created = await gql(`mutation($repo: ID!, $cat: ID!, $title: String!, $body: String!) {
        createDiscussion(input: {repositoryId: $repo, categoryId: $cat, title: $title, body: $body}) { discussion { ${DISCUSSION} } }
      }`, {
        repo: repository.id, cat: category.id, title: key,
        body: `**${s.name}**\n\n${s.description || ""}\n\n\`\`\`\ndkit setup install ${key}\n\`\`\`\n\n👍 this post if you like the setup, and comment to review it or ask questions.`,
      });
      d = created.createDiscussion.discussion;
    }
    const stacks = s.stacks ?? [];
    const languages = [...new Set([...s.tools, ...stacks.flatMap((r) => r.machine ?? [])].map((t) => LANGUAGE[t]).filter(Boolean))];
    setups.push({
      author, id: s.id, name: s.name, description: s.description ?? "", tags: s.tags ?? [],
      tools: s.tools, stacks: stacks.map((r) => r.id), languages,
      createdAt: firstAdded(rel), featured: featured.has(key),
      likes: d.reactions.totalCount, discussion: d.url,
      reviewCount: d.comments.totalCount,
      reviews: d.comments.nodes.filter((c) => c.author).reverse().map((c) => ({
        author: c.author.login, body: c.bodyText.slice(0, 280), url: c.url, createdAt: c.createdAt,
      })),
    });
  }
}

writeFileSync("index.json", JSON.stringify({ format: "dkit-registry", version: 1, setups }, null, 2) + "\n");
console.log(`index.json: ${setups.length} setup(s)`);
