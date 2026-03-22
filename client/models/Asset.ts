import mongoose, { Schema, type InferSchemaType } from "mongoose";

const assetSchema = new Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      enum: ["netflu", "the-playoffs", "prensa-football"],
    },
    name: { type: String, required: true },
    sport: { type: String, required: true, enum: ["football", "basketball"] },
    leagues: [
      {
        id: { type: Number, required: true },
        name: { type: String, required: true },
        country: { type: String },
      },
    ],
    teamIds: [Number],
    languages: [{ type: String, required: true }],
    toneDescription: { type: String, required: true },
    trendKeywords: [String],
    trendRegions: [String],
  },
  { timestamps: true }
);

export type IAsset = InferSchemaType<typeof assetSchema>;

export const Asset =
  mongoose.models.Asset || mongoose.model("Asset", assetSchema);
