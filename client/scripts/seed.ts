// Seed script — run with: bunx tsx scripts/seed.ts
import mongoose from "mongoose";
import { Asset } from "../models/Asset";

const MONGODB_URI = process.env.MONGODB_URI || "";

const assets = [
  {
    slug: "netflu",
    name: "Netflu",
    sport: "football",
    leagues: [
      { id: 71, name: "Brasileirão Série A", country: "Brazil" },
      { id: 604, name: "Campeonato Carioca", country: "Brazil" },
      { id: 13, name: "Copa Libertadores", country: "World" },
    ],
    teamIds: [124], // Fluminense
    languages: ["pt"],
    toneDescription:
      "Passionate Fluminense FC fan community. Emotional, uses emojis, refers to team as Tricolor.",
    trendKeywords: ["Fluminense", "Brasileirão", "Campeonato Carioca", "Flu", "Tricolor"],
    trendRegions: ["BR"],
  },
  {
    slug: "the-playoffs",
    name: "The Playoffs",
    sport: "basketball",
    leagues: [
      { id: 12, name: "NBA", country: "USA" },
    ],
    teamIds: [], // Covers all NBA teams
    languages: ["pt", "en", "es"],
    toneDescription:
      "High-energy NBA content. Bold takes, US sports culture, multi-language.",
    trendKeywords: ["NBA", "NBA Playoffs", "Basketball", "NBA Finals"],
    trendRegions: ["US", "BR", "MX"],
  },
  {
    slug: "prensa-football",
    name: "Prensa Football",
    sport: "football",
    leagues: [
      { id: 265, name: "Primera División de Chile", country: "Chile" },
      { id: 13, name: "Copa Libertadores", country: "World" },
      { id: 264, name: "Copa Chile", country: "Chile" },
    ],
    teamIds: [], // Covers all Chilean football
    languages: ["es"],
    toneDescription:
      "Serious Chilean sports media. Tactical analysis, native Chilean Spanish.",
    trendKeywords: [
      "La Roja",
      "Campeonato Nacional Chile",
      "Copa Libertadores",
      "Colo Colo",
      "Universidad de Chile",
    ],
    trendRegions: ["CL"],
  },
];

async function seed() {
  console.log("🌱 Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI);
  console.log("✅ Connected!");

  console.log("🗑️  Clearing existing assets...");
  await Asset.deleteMany({});

  console.log("📦 Inserting assets...");
  for (const asset of assets) {
    await Asset.create(asset);
    console.log(`  ✅ ${asset.name} (${asset.slug})`);
  }

  console.log("\n🎉 Seed complete!");
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
