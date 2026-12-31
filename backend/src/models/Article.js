import mongoose from 'mongoose';

const articleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    summary: { type: String, required: true, maxlength: 500 },
    content: { type: String, required: true },
    category: { type: String, required: true, trim: true, index: true },
    subcategory: { type: String, default: '', trim: true },
    tags: [{ type: String, trim: true, lowercase: true, index: true }],
    coverImage: { type: String, default: '' },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    readingTimeMinutes: { type: Number, default: 6, min: 1 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, default: 'Vishnu Hidesh' },
    authorAvatar: { type: String, default: '' },
    relatedArticles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Article' }],
    publishedAt: { type: Date, default: null, index: true }
  },
  { timestamps: true }
);

articleSchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text' });

export const Article = mongoose.model('Article', articleSchema);
