import mongoose from 'mongoose';

export const PARCEL_STATUSES = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required.'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required.'],
    },
    customerEmail: {
      type: String,
      required: [true, 'Customer email is required.'],
      lowercase: true,
      trim: true,
    },
    originHub: {
      type: String,
      required: [true, 'Origin hub is required.'],
      trim: true,
      minlength: [2, 'Origin hub must be at least 2 characters.'],
      maxlength: [100, 'Origin hub cannot exceed 100 characters.'],
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required.'],
      trim: true,
      minlength: [2, 'Destination city must be at least 2 characters.'],
      maxlength: [100, 'Destination city cannot exceed 100 characters.'],
    },
    weightKg: {
      type: Number,
      required: [true, 'Weight is required.'],
      min: [0.01, 'Weight must be greater than 0 kg.'],
      max: [100, 'Weight cannot exceed 100 kg.'],
    },
    serviceType: {
      type: String,
      required: [true, 'Service type is required.'],
      enum: {
        values: ['standard', 'express'],
        message: 'Service type must be either standard or express.',
      },
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: PARCEL_STATUSES,
        message: 'Invalid parcel status.',
      },
      default: 'booked',
      lowercase: true,
      trim: true,
    },
    charge: {
      type: Number,
      required: [true, 'Charge is required.'],
      min: [0, 'Charge cannot be negative.'],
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

parcelSchema.index({ customerId: 1, status: 1, createdAt: -1 });

const Parcel = mongoose.model('Parcel', parcelSchema);
export default Parcel;
