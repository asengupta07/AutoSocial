import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Post } from "@/models/Post";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/posts/:id
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    const { id } = await params;
    const post = await Post.findById(id).lean();

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Post not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: post });
  } catch (error) {
    console.error("GET /api/posts/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch post" },
      { status: 500 }
    );
  }
}

// PATCH /api/posts/:id — Update post
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await request.json();

    const post = await Post.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Post not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: post });
  } catch (error) {
    console.error("PATCH /api/posts/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update post" },
      { status: 500 }
    );
  }
}

// DELETE /api/posts/:id
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    await connectDB();
    const { id } = await params;
    const post = await Post.findByIdAndDelete(id);

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Post not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Post deleted" });
  } catch (error) {
    console.error("DELETE /api/posts/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete post" },
      { status: 500 }
    );
  }
}
