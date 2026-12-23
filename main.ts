// Entry program for the make.fun "Boost make.fun's newest posts on X"
// bounty (boost-x-daily-20261222-2000).
//
// It reads POSTS.json from the bot directory, checks that the list holds
// one to four X status links, all from a single account and with no
// repeated post id, then copies the file into the output directory and
// confirms the copy matches the original byte for byte. Anything that
// fails a check stops the run with a clear message instead of writing
// a bad list downstream.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const FILE_NAME = "POSTS.json";
const MAX_POSTS = 4;

// A status link looks like https://x.com/<handle>/status/<digits>.
// twitter.com and the www./mobile. hosts count as the same shape.
const STATUS_LINK =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)\/?$/;

function fail(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

function loadRawPosts(): Buffer {
  const path = join(BOT_DIR, FILE_NAME);
  try {
    return readFileSync(path);
  } catch {
    fail(`cannot read ${path}`);
  }
}

function parsePostList(raw: Buffer): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.toString("utf8"));
  } catch {
    fail("file is not valid JSON");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail("top level must be an object");
  }
  const posts = (parsed as Record<string, unknown>).posts;
  if (!Array.isArray(posts)) {
    fail('"posts" must be an array');
  }
  if (posts.length < 1 || posts.length > MAX_POSTS) {
    fail(`"posts" must hold 1 to ${MAX_POSTS} links, found ${posts.length}`);
  }
  for (const entry of posts) {
    if (typeof entry !== "string" || entry.trim() !== entry || entry === "") {
      fail("every post entry must be a non-empty link string");
    }
  }
  return posts as string[];
}

function checkLinks(links: string[]): void {
  const seenIds = new Set<string>();
  let account: string | null = null;
  for (const link of links) {
    const match = STATUS_LINK.exec(link);
    if (match === null) {
      fail(`not an X status link: ${link}`);
    }
    const handle = match[1].toLowerCase();
    const id = match[2];
    if (account === null) {
      account = handle;
    } else if (handle !== account) {
      fail(`links mix accounts @${account} and @${handle}`);
    }
    if (seenIds.has(id)) {
      fail(`post id ${id} appears more than once`);
    }
    seenIds.add(id);
  }
}

function publish(raw: Buffer): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const target = join(OUTPUT_DIR, FILE_NAME);
  writeFileSync(target, raw);
  const written = readFileSync(target);
  if (!written.equals(raw)) {
    fail("output copy differs from the source file");
  }
}

function describe(links: string[]): string {
  // One short line per link so the run log shows exactly what shipped.
  return links
    .map((link, index) => {
      const match = STATUS_LINK.exec(link);
      const handle = match?.[1] ?? "?";
      const id = match?.[2] ?? "?";
      return `  ${index + 1}. @${handle} post ${id}`;
    })
    .join("\n");
}

const raw = loadRawPosts();
const links = parsePostList(raw);
checkLinks(links);
publish(raw);
console.log(`POSTS.json ok: ${links.length} post link(s) copied to ${OUTPUT_DIR}`);
console.log(describe(links));
