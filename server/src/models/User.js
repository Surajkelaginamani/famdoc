import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    mobile: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    householdId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Household',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['admin', 'head', 'member'],
      default: 'member',
      required: true,
    },
    language: {
      type: String,
      enum: ['en', 'kn'],
      default: 'en',
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: this._id,
    name: this.name,
    mobile: this.mobile,
    householdId: this.householdId,
    role: this.role,
    language: this.language,
    mustChangePassword: this.mustChangePassword,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
