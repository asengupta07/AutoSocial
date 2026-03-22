import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import { Asset } from "@/models/Asset";

// GET /api/assets — List all assets
export async function GET() {
  try {
    await connectDB();
    const assets = await Asset.find().lean();
    return NextResponse.json({ success: true, data: assets });
  } catch (error) {
    console.error("GET /api/assets error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch assets" },
      { status: 500 }
    );
  }
}
