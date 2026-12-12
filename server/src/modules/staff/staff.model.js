import mongoose from 'mongoose';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function omitPasswordHash(_document, value) {
  delete value.passwordHash;
  return value;
}

const staffSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: emailPattern,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      maxlength: 255,
    },
    role: {
      type: String,
      required: true,
      enum: ['admin', 'receptionist'],
      default: 'receptionist',
    },
    active: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: omitPasswordHash },
    toObject: { transform: omitPasswordHash },
  },
);

staffSchema.index({ email: 1 }, { unique: true });

const Staff = mongoose.models.Staff ?? mongoose.model('Staff', staffSchema);

export default Staff;
