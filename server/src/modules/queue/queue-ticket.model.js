import mongoose from 'mongoose';
import { getKolkataServiceDate, isValidServiceDate } from './service-date.js';

const ticketStatuses = ['waiting', 'called', 'completed', 'skipped'];

const queueTicketSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    trackingIdHash: {
      type: String,
      select: false,
      immutable: true,
      match: /^[0-9a-f]{64}$/,
    },
    tokenNumber: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Token number must be a whole number.',
      },
    },
    serviceDate: {
      type: String,
      required: true,
      default: () => getKolkataServiceDate(),
      validate: {
        validator: isValidServiceDate,
        message: 'Service date must be a valid YYYY-MM-DD date.',
      },
    },
    status: {
      type: String,
      required: true,
      enum: ticketStatuses,
      default: 'waiting',
    },
    registeredAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

queueTicketSchema.index(
  { serviceDate: 1, tokenNumber: 1 },
  { unique: true },
);
queueTicketSchema.index(
  { trackingIdHash: 1 },
  { unique: true, sparse: true },
);
queueTicketSchema.index(
  { serviceDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'called' },
  },
);
queueTicketSchema.index({ serviceDate: 1, status: 1, tokenNumber: 1 });
queueTicketSchema.index({ patient: 1, serviceDate: -1 });

const QueueTicket =
  mongoose.models.QueueTicket ??
  mongoose.model('QueueTicket', queueTicketSchema);

export default QueueTicket;
