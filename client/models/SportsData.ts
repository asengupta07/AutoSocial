import mongoose, { Schema, type InferSchemaType } from "mongoose";

const sportsDataSchema = new Schema(
  {
    sport: { type: String, required: true, enum: ["football", "basketball"] },
    endpoint: { type: String, required: true },
    params: { type: Schema.Types.Mixed, required: true },
    data: { type: Schema.Types.Mixed, required: true },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Auto-expire cached data after 2 hours
sportsDataSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 7200 });
sportsDataSchema.index({ sport: 1, endpoint: 1 });

export type ISportsData = InferSchemaType<typeof sportsDataSchema>;

export const SportsData =
  mongoose.models.SportsData ||
  mongoose.model("SportsData", sportsDataSchema);
