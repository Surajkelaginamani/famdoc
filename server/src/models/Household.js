import mongoose from 'mongoose';

const householdSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
  },
  { timestamps: true }
);

export const Household = mongoose.model('Household', householdSchema);
