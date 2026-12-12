import mongoose from 'mongoose';
import { getKolkataServiceDate, isValidServiceDate } from './service-date.js';

const dailyCounterSchema = new mongoose.Schema({
  serviceDate: {
    type: String,
    required: true,
    default: () => getKolkataServiceDate(),
    validate: {
      validator: isValidServiceDate,
      message: 'Service date must be a valid YYYY-MM-DD date.',
    },
  },
  lastIssuedTokenNumber: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Last issued token number must be a whole number.',
    },
  },
});

dailyCounterSchema.index({ serviceDate: 1 }, { unique: true });

dailyCounterSchema.statics.nextTokenNumber = async function (
  serviceDate = getKolkataServiceDate(),
) {
  if (!isValidServiceDate(serviceDate)) {
    throw new TypeError('serviceDate must be a valid YYYY-MM-DD date.');
  }

  const filter = { serviceDate };
  const update = { $inc: { lastIssuedTokenNumber: 1 } };
  const options = {
    upsert: true,
    returnDocument: 'after',
    runValidators: true,
    setDefaultsOnInsert: true,
  };

  try {
    const counter = await this.findOneAndUpdate(filter, update, options);
    if (!counter) {
      throw new Error('Unable to allocate the next daily token number.');
    }

    return counter.lastIssuedTokenNumber;
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    const counter = await this.findOneAndUpdate(filter, update, {
      ...options,
      upsert: false,
    });

    if (!counter) {
      throw error;
    }

    return counter.lastIssuedTokenNumber;
  }
};

const DailyCounter =
  mongoose.models.DailyCounter ??
  mongoose.model('DailyCounter', dailyCounterSchema);

export default DailyCounter;
