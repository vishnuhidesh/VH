import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    summary: { type: String, default: '', maxlength: 500 },
    content: { type: String, required: true },
    category: { type: String, default: 'Fundamentals', trim: true, index: true },
    tags: [{ type: String, trim: true, lowercase: true, index: true }],
    coverImage: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    readingTimeMinutes: { type: Number, default: 5, min: 1 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, default: 'Vishnu Hidesh' },
    relatedNotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Note' }],
    publishedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

noteSchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text' });

export const Note = mongoose.model('Note', noteSchema);
