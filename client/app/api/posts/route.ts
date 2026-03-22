import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Post } from "@/models/Post";

// GET /api/posts — List all posts (filterable)
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const asset = searchParams.get("asset");
    const limit = parseInt(searchParams.get("limit") || "50");

    const filter: Record<string, string> = {};
    if (status) filter.status = status;
    if (asset) filter.asset = asset;

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return NextResponse.json({ success: true, data: posts });
  } catch (error) {
    console.error("GET /api/posts error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch posts" },
      { status: 500 }
    );
  }
}

// POST /api/posts — Create a post manually
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();

    const post = await Post.create({
      ...body,
      status: body.status || "draft",
    });

    return NextResponse.json({ success: true, data: post }, { status: 201 });
  } catch (error) {
    console.error("POST /api/posts error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create post" },
      { status: 500 }
    );
  }
}
