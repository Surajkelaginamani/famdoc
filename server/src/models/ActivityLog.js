import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    default: null,
    index: true,
  },
  action: {
    type: String,
    enum: [
      'upload',
      'view',
      'download',
      'share',
      'revoke_share',
      'update',
      'delete',
      'restore',
      'public_download',
    ],
    required: true,
  },
  documentTitle: {
    type: String,
    default: '',
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
