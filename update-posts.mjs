// Replace POSTS.json with the real post links once they are up.
// Usage: node update-posts.mjs <link> [link] [link] [link]
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const links = process.argv.slice(2);
if (links.length < 1 || links.length > 4) {
  console.error("usage: node update-posts.mjs <1-4 X status links>");
  process.exit(1);
}
const pattern = /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/[0-9]+\/?$/;
for (const link of links) {
  if (!pattern.test(link)) {
    console.error(`not an X status link: ${link}`);
    process.exit(1);
  }
}
const target = join(dirname(fileURLToPath(import.meta.url)), "POSTS.json");
writeFileSync(target, JSON.stringify({ posts: links }, null, 2) + "\n");
console.log(`POSTS.json updated with ${links.length} link(s)`);
