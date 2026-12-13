import mongoose from 'mongoose';

export const FOLDERS = [
  'Aadhaar',
  'PAN',
  'Land Records',
  'Property',
  'Education',
  'Medical',
  'Insurance',
  'Vehicle',
  'Bank',
  'Other',
];

export const VISIBILITIES = ['private', 'household', 'family'];

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    folder: {
      type: String,
      enum: FOLDERS,
      default: 'Other',
      required: true,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    householdId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Household',
      required: true,
      index: true,
    },
    visibility: {
      type: String,
      enum: VISIBILITIES,
      default: 'private',
      required: true,
      index: true,
    },
    storageKey: {
      type: String,
      required: true,
      unique: true,
    },
    originalFilename: {
      type: String,
      trim: true,
      default: 'document',
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
      max: 25 * 1024 * 1024,
    },
    expiryDate: {
      type: Date,
      default: null,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    lastReminderSentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

documentSchema.index({ ownerId: 1, deletedAt: 1 });
documentSchema.index({ householdId: 1, visibility: 1, deletedAt: 1 });

export const Document = mongoose.model('Document', documentSchema);
