import mongoose from 'mongoose';

const phonePattern = /^\+?[1-9]\d{6,14}$/;

function normalizePhone(value) {
  return typeof value === 'string' ? value.replace(/[\s().-]/g, '') : value;
}

const patientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    age: {
      type: Number,
      required: true,
      min: 0,
      max: 120,
      validate: {
        validator: Number.isInteger,
        message: 'Age must be a whole number.',
      },
    },
    phone: {
      type: String,
      required: true,
      set: normalizePhone,
      maxlength: 16,
      match: phonePattern,
    },
  },
  { timestamps: true },
);

const Patient =
  mongoose.models.Patient ?? mongoose.model('Patient', patientSchema);

export default Patient;
