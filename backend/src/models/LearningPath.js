import mongoose from 'mongoose';

const assessmentQuestionSchema = new mongoose.Schema(
  {
    prompt: { type: String, required: true },
    options: { type: [String], required: true },
    correctOptionIndex: { type: Number, required: true, select: false },
    explanation: { type: String, default: '' }
  },
  { _id: true }
);

const moduleSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true, default: 1 },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    estimatedMinutes: { type: Number, default: 30, min: 5 },
    noteIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Note' }],
    articleIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Article' }],
    labIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lab' }],
    assessment: { type: [assessmentQuestionSchema], default: [] }
  },
  { _id: true }
);

const learningPathSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, required: true, maxlength: 600 },
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner', index: true },
    category: { type: String, default: 'General Security', trim: true },
    estimatedHours: { type: Number, default: 6, min: 1 },
    coverImage: { type: String, default: '' },
    modules: { type: [moduleSchema], default: [] },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    publishedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

learningPathSchema.index({ title: 'text', description: 'text', category: 'text' });

export const LearningPath = mongoose.model('LearningPath', learningPathSchema);
