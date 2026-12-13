import { createHash, randomBytes } from 'node:crypto';
import DailyCounter from '../queue/daily-counter.model.js';
import { getQueueEstimate } from '../queue/queue.service.js';
import QueueTicket from '../queue/queue-ticket.model.js';
import { getKolkataServiceDate } from '../queue/service-date.js';
import Patient from './patient.model.js';

function hashTrackingId(trackingId) {
  return createHash('sha256').update(trackingId).digest('hex');
}

export async function registerPatient(details) {
  const serviceDate = getKolkataServiceDate();
  const trackingId = randomBytes(32).toString('base64url');
  let patient;
  let ticket;

  try {
    patient = await Patient.create(details);
    const tokenNumber = await DailyCounter.nextTokenNumber(serviceDate);
    const estimate = await getQueueEstimate(serviceDate, tokenNumber);

    ticket = await QueueTicket.create({
      patient: patient._id,
      tokenNumber,
      serviceDate,
      status: 'waiting',
      trackingIdHash: hashTrackingId(trackingId),
    });

    return {
      tokenNumber: ticket.tokenNumber,
      trackingId,
      serviceDate: ticket.serviceDate,
      status: ticket.status,
      ...estimate,
    };
  } catch (error) {
    if (patient && !ticket) {
      try {
        await Patient.deleteOne({ _id: patient._id });
      } catch (cleanupError) {
        console.error(
          'Patient registration cleanup failed:',
          cleanupError?.name ?? 'UnknownError',
        );
      }
    }

    throw error;
  }
}
