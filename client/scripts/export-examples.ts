/**
 * Export generated post examples from DB to docs/examples/
 * Requirements: min 5 posts, 2 assets, 2 languages, 2 platforms
 *
 * Run: cd client && npx tsx scripts/export-examples.ts
 * (Loads MONGODB_URI from .env.local - copy from .env.example)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import * as fs from "fs";
import * as path from "path";
import mongoose from "mongoose";
import { Post } from "../models/Post";

const MONGODB_URI = process.env.MONGODB_URI;
const EXAMPLES_DIR = path.join(process.cwd(), "..", "docs", "examples");

interface Coverage {
  assets: Set<string>;
  languages: Set<string>;
  platforms: Set<string>;
}

function toExample(post: { asset: string; template: string; language: string; platform: string; title: string; body: string; hashtags?: string[]; visualSuggestions?: string; status: string; createdAt?: Date }) {
  return {
    asset: post.asset,
    template: post.template,
    language: post.language,
    platform: post.platform,
    title: post.title,
    body: post.body,
    hashtags: post.hashtags || [],
    ...(post.visualSuggestions && { visualSuggestions: post.visualSuggestions }),
    charCount: post.body?.length ?? 0,
    status: post.status,
    ...(post.createdAt && { createdAt: post.createdAt }),
  };
}

function suggestMissing(coverage: Coverage): string[] {
  const suggestions: string[] = [];
  if (coverage.assets.size < 2) suggestions.push(`At least 2 assets (have: ${[...coverage.assets].join(", ") || "none"})`);
  if (coverage.languages.size < 2) suggestions.push(`At least 2 languages (have: ${[...coverage.languages].join(", ") || "none"})`);
  if (coverage.platforms.size < 2) suggestions.push(`At least 2 platforms (have: ${[...coverage.platforms].join(", ") || "none"})`);
  return suggestions;
}

async function main() {
  if (!MONGODB_URI) {
    console.error("❌ MONGODB_URI not set. Use .env.local or export MONGODB_URI.");
    process.exit(1);
  }

  console.log("📡 Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI);

  const posts = await Post.find({}).sort({ createdAt: -1 }).limit(50).lean();
  console.log(`📦 Found ${posts.length} posts in DB\n`);

  const coverage: Coverage = { assets: new Set(), languages: new Set(), platforms: new Set() };
  const selected: typeof posts = [];
  const used = new Set<string>();

  for (const post of posts) {
    if (selected.length >= 10) break;
    const key = `${post.asset}-${post.template}-${post.language}-${post.platform}`;
    if (used.has(key)) continue;
    used.add(key);
    selected.push(post);
    coverage.assets.add(post.asset);
    coverage.languages.add(post.language);
    coverage.platforms.add(post.platform);
  }

  if (selected.length < 5 || coverage.assets.size < 2 || coverage.languages.size < 2 || coverage.platforms.size < 2) {
    console.log("⚠️  DB does not have enough variety. Requirements:");
    console.log("   - Minimum 5 posts");
    console.log("   - 2 different assets (netflu, the-playoffs, prensa-football)");
    console.log("   - 2 different languages (pt, en, es)");
    console.log("   - 2 different platforms (twitter, instagram, facebook)\n");
    const missing = suggestMissing(coverage);
    if (missing.length) {
      console.log("📝 Generate these to fill gaps:");
      missing.forEach((m) => console.log("   -", m));
      console.log("\n   Suggested combinations to generate:");
      const assets = ["netflu", "the-playoffs", "prensa-football"];
      const langs = ["pt", "en", "es"];
      const platforms = ["twitter", "instagram"];
      const need: string[] = [];
      if (coverage.assets.size < 2) need.push("another asset");
      if (coverage.languages.size < 2) need.push("another language");
      if (coverage.platforms.size < 2) need.push("another platform");
      console.log("   - netflu + post-match + pt + (any)");
      console.log("   - the-playoffs + match-preview + en + twitter");
      console.log("   - the-playoffs + trending-reaction + es + instagram");
      console.log("   - prensa-football + top-scorers + es + (any)");
    }
    await mongoose.disconnect();
    process.exit(1);
  }

  if (!fs.existsSync(EXAMPLES_DIR)) {
    fs.mkdirSync(EXAMPLES_DIR, { recursive: true });
  }

  for (let i = 0; i < selected.length; i++) {
    const post = selected[i];
    const example = toExample(post as Parameters<typeof toExample>[0]);
    const filename = `${post.asset}-${post.template}-${post.language}-${post.platform}.json`;
    const filepath = path.join(EXAMPLES_DIR, filename);
    fs.writeFileSync(filepath, JSON.stringify(example, null, 2), "utf-8");
    console.log(`   ✅ ${filename}`);
  }

  console.log(`\n✅ Exported ${selected.length} examples to docs/examples/`);
  console.log(`   Assets: ${[...coverage.assets].join(", ")}`);
  console.log(`   Languages: ${[...coverage.languages].join(", ")}`);
  console.log(`   Platforms: ${[...coverage.platforms].join(", ")}`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("❌", err);
  process.exit(1);
});
