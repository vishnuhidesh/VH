import mongoose from 'mongoose';

export const LAB_CATEGORIES = [
  'Active Directory',
  'Web Application Security',
  'Linux',
  'Windows',
  'Network Security',
  'Digital Forensics',
  'Detection Engineering',
  'Privilege Escalation'
];

export const LAB_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

const labTaskSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true, default: 1 },
    title: { type: String, required: true, trim: true },
    instructions: { type: String, required: true },
    hint: { type: String, default: '' },
    validationType: { type: String, enum: ['acknowledgement', 'answer'], default: 'acknowledgement' },
    expectedAnswerHash: { type: String, default: '', select: false },
    points: { type: Number, default: 10, min: 0 }
  },
  { _id: true }
);

// Architecture stub for future isolated disposable container provisioning.
// Never executed inside the main Express backend.
const labRuntimeSpecSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ['guided', 'container-planned'], default: 'guided' },
    imageRef: { type: String, default: '' },
    ttlMinutes: { type: Number, default: 60 },
    exposedPorts: { type: [Number], default: [] },
    networkProfile: { type: String, default: 'isolated-none' }
  },
  { _id: false }
);

const labSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, maxlength: 600 },
    overview: { type: String, default: '' },
    category: { type: String, enum: LAB_CATEGORIES, required: true, index: true },
    difficulty: { type: String, enum: LAB_DIFFICULTIES, default: 'Intermediate', index: true },
    estimatedMinutes: { type: Number, default: 45, min: 5 },
    prerequisites: { type: [String], default: [] },
    learningObjectives: { type: [String], default: [] },
    tags: [{ type: String, trim: true, lowercase: true }],
    coverImage: { type: String, default: '' },
    tasks: { type: [labTaskSchema], default: [] },
    runtimeSpec: { type: labRuntimeSpecSchema, default: () => ({}) },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

labSchema.index({ name: 'text', description: 'text', overview: 'text', tags: 'text' });

export const Lab = mongoose.model('Lab', labSchema);
