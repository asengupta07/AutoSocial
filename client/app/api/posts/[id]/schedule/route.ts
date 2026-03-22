import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Post } from "@/models/Post";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// PATCH /api/posts/:id/schedule — Schedule a post
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    const { id } = await params;
    const { scheduledAt } = await request.json();

    if (!scheduledAt) {
      return NextResponse.json(
        { success: false, error: "scheduledAt is required" },
        { status: 400 }
      );
    }

    const post = await Post.findByIdAndUpdate(
      id,
      {
        status: "scheduled",
        scheduledAt: new Date(scheduledAt),
      },
      { new: true, runValidators: true }
    ).lean();

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Post not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: post });
  } catch (error) {
    console.error("PATCH /api/posts/:id/schedule error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to schedule post" },
      { status: 500 }
    );
  }
}
