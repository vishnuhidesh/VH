import mongoose from 'mongoose';

const taxonomySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true, index: true },
    kind: { type: String, enum: ['category', 'tag'], required: true, index: true },
    scope: {
      type: String,
      enum: ['all', 'note', 'article', 'research', 'lab', 'learning'],
      default: 'all'
    },
    description: { type: String, default: '', maxlength: 240 }
  },
  { timestamps: true }
);

taxonomySchema.index({ slug: 1, kind: 1 }, { unique: true });

export const Taxonomy = mongoose.model('Taxonomy', taxonomySchema);
