import mongoose from 'mongoose';

const providerSyncStatusSchema = new mongoose.Schema(
  {
    providerKey: {
      type: String,
      required: true,
      unique: true,
      enum: ['the-hacker-news', 'bleepingcomputer', 'nvd', 'cisa-kev']
    },
    label: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['never', 'healthy', 'degraded', 'disabled'],
      default: 'never'
    },
    lastAttemptedAt: { type: Date, default: null },
    lastSuccessAt: { type: Date, default: null },
    recordsFetched: { type: Number, default: 0 },
    recordsUpserted: { type: Number, default: 0 },
    syncDurationMs: { type: Number, default: 0 },
    latestError: { type: String, default: '' }
  },
  { timestamps: true }
);

export const ProviderSyncStatus = mongoose.model('ProviderSyncStatus', providerSyncStatusSchema);
