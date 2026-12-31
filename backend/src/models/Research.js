import mongoose from 'mongoose';

export const RESEARCH_TYPES = [
  'Vulnerability Research',
  'Technical Investigation',
  'Malware Analysis',
  'Threat Intelligence',
  'Detection Research',
  'CTF Writeup',
  'Security Experiment'
];

const researchSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    type: { type: String, enum: RESEARCH_TYPES, default: 'Technical Investigation', index: true },
    summary: { type: String, required: true, maxlength: 500 },
    content: { type: String, required: true },
    category: { type: String, default: 'Research', trim: true, index: true },
    tags: [{ type: String, trim: true, lowercase: true, index: true }],
    severity: { type: String, enum: ['info', 'low', 'medium', 'high', 'critical', 'n/a'], default: 'n/a' },
    coverImage: { type: String, default: '' },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    readingTimeMinutes: { type: Number, default: 10, min: 1 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, default: 'Vishnu Hidesh' },
    relatedResearch: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Research' }],
    publishedAt: { type: Date, default: null, index: true }
  },
  { timestamps: true }
);

researchSchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text' });

export const Research = mongoose.model('Research', researchSchema);
