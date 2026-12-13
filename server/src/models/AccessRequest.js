import mongoose from 'mongoose';

const accessRequestSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'once', 'always', 'used', 'denied'],
      default: 'pending',
      required: true,
    },
    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

accessRequestSchema.index({ documentId: 1, requesterId: 1 }, { unique: true });

export const AccessRequest = mongoose.model('AccessRequest', accessRequestSchema);
