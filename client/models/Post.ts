import mongoose, { Schema, type InferSchemaType } from "mongoose";

const postSchema = new Schema(
  {
    asset: {
      type: String,
      required: true,
      enum: ["netflu", "the-playoffs", "prensa-football"],
    },
    template: {
      type: String,
      required: true,
      enum: ["post-match", "match-preview", "trending-reaction", "top-scorers"],
    },
    language: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    hashtags: [String],
    platform: {
      type: String,
      default: "twitter",
      enum: ["twitter", "instagram", "facebook", "all"],
    },
    status: {
      type: String,
      required: true,
      default: "draft",
      enum: ["draft", "scheduled", "published"],
    },
    scheduledAt: { type: Date },
    publishedAt: { type: Date },
    sourceData: { type: Schema.Types.Mixed },
    generatedBy: { type: String, default: "gemini" },
    visualSuggestions: { type: String },
  },
  { timestamps: true }
);

postSchema.index({ status: 1, scheduledAt: 1 });
postSchema.index({ asset: 1, status: 1 });

export type IPost = InferSchemaType<typeof postSchema>;

export const Post =
  mongoose.models.Post || mongoose.model("Post", postSchema);
