import mongoose, { Schema, type InferSchemaType } from "mongoose";

const trendSchema = new Schema(
  {
    asset: {
      type: String,
      required: true,
      enum: ["netflu", "the-playoffs", "prensa-football"],
    },
    keywords: [String],
    region: { type: String, required: true },
    trendingTopics: [
      {
        title: { type: String, required: true },
        value: { type: Number },
        relatedQueries: [String],
      },
    ],
    interestOverTime: { type: Schema.Types.Mixed },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Auto-expire trends after 6 hours
trendSchema.index({ fetchedAt: 1 }, { expireAfterSeconds: 21600 });
trendSchema.index({ asset: 1 });

export type ITrend = InferSchemaType<typeof trendSchema>;

export const Trend =
  mongoose.models.Trend || mongoose.model("Trend", trendSchema);
