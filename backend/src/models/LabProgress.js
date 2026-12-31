import mongoose from 'mongoose';

const labProgressSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    labId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lab', required: true, index: true },
    completedTaskIds: [{ type: mongoose.Schema.Types.ObjectId }],
    revealedHintTaskIds: [{ type: mongoose.Schema.Types.ObjectId }],
    completedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

labProgressSchema.index({ userId: 1, labId: 1 }, { unique: true });

export const LabProgress = mongoose.model('LabProgress', labProgressSchema);
