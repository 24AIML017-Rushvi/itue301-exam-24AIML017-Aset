import mongoose from 'mongoose';

const hubSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Hub code is required.'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [20, 'Hub code cannot exceed 20 characters.'],
    },
    name: {
      type: String,
      required: [true, 'Hub name is required.'],
      trim: true,
      minlength: [2, 'Hub name must be at least 2 characters.'],
      maxlength: [100, 'Hub name cannot exceed 100 characters.'],
    },
    city: {
      type: String,
      required: [true, 'City is required.'],
      trim: true,
      minlength: [2, 'City must be at least 2 characters.'],
      maxlength: [80, 'City cannot exceed 80 characters.'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required.'],
      min: [1, 'Capacity must be at least 1.'],
      max: [100000, 'Capacity cannot exceed 100000.'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

hubSchema.index({ city: 1, isActive: 1 });

const Hub = mongoose.model('Hub', hubSchema);
export default Hub;
