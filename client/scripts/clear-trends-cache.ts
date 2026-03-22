/** Clear trends cache from MongoDB — run before demo */
import { config } from "dotenv";
config({ path: ".env.local" });
import mongoose from "mongoose";
import { Trend } from "../models/Trend";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI required");
  process.exit(1);
}

await mongoose.connect(uri);
const r = await Trend.deleteMany({});
console.log("✅ Cleared", r.deletedCount, "trends from cache");
await mongoose.disconnect();
process.exit(0);
