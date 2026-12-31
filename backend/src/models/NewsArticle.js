import mongoose from 'mongoose';

const newsArticleSchema = new mongoose.Schema(
  {
    canonicalUrl: { type: String, required: true, unique: true, trim: true, index: true },
    guid: { type: String, default: '', trim: true },
    title: { type: String, required: true, trim: true, maxlength: 320 },
    description: { type: String, default: '', maxlength: 1200 },
    publisher: {
      type: String,
      required: true,
      enum: ['The Hacker News', 'BleepingComputer'],
      index: true
    },
    providerKey: { type: String, required: true, index: true },
    category: { type: String, default: 'Security News', trim: true },
    sourceUrl: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: '', trim: true },
    publishedAt: { type: Date, required: true, index: true }
  },
  { timestamps: true }
);

newsArticleSchema.index({ title: 'text', description: 'text', publisher: 'text' });
newsArticleSchema.index({ publisher: 1, publishedAt: -1 });

export const NewsArticle = mongoose.model('NewsArticle', newsArticleSchema);
