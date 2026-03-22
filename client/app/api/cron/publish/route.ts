import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Post } from "@/models/Post";

// GET /api/cron/publish — Simulated cron: publish all due scheduled posts
export async function GET() {
  try {
    await connectDB();
    const now = new Date();

    // Find posts that are scheduled and past their scheduledAt time
    const duePosts = await Post.find({
      status: "scheduled",
      scheduledAt: { $lte: now },
    });

    const published = [];

    for (const post of duePosts) {
      post.status = "published";
      post.publishedAt = now;
      await post.save();

      // Simulated publish — console.log the payload
      console.log("\n📢 ═══════════════════════════════════════════════");
      console.log("🚀 SIMULATED PUBLISH");
      console.log("═══════════════════════════════════════════════════");
      console.log(`📌 Asset:    ${post.asset}`);
      console.log(`📝 Title:    ${post.title}`);
      console.log(`💬 Body:     ${post.body}`);
      console.log(`#️⃣  Tags:     ${post.hashtags?.join(", ")}`);
      console.log(`📱 Platform: ${post.platform}`);
      console.log(`🌐 Language: ${post.language}`);
      console.log(`⏰ Time:     ${now.toISOString()}`);
      console.log("═══════════════════════════════════════════════════\n");

      published.push({
        id: post._id,
        title: post.title,
        asset: post.asset,
        publishedAt: now,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Published ${published.length} post(s)`,
      data: published,
    });
  } catch (error) {
    console.error("GET /api/cron/publish error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to publish posts" },
      { status: 500 }
    );
  }
}
