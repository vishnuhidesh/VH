import mongoose from 'mongoose';

const assessmentResultSchema = new mongoose.Schema(
  {
    moduleId: { type: mongoose.Schema.Types.ObjectId, required: true },
    score: { type: Number, required: true },
    total: { type: Number, required: true },
    passed: { type: Boolean, required: true },
    submittedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const learningProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    pathId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningPath', required: true, index: true },
    completedModuleIds: [{ type: mongoose.Schema.Types.ObjectId }],
    assessmentResults: { type: [assessmentResultSchema], default: [] },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

learningProgressSchema.index({ userId: 1, pathId: 1 }, { unique: true });

export const LearningProgress = mongoose.model('LearningProgress', learningProgressSchema);
