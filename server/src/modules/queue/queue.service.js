import { createHash } from 'node:crypto';
import { getAverageConsultationMinutes } from '../../config/queue.js';
import { HttpError } from '../../errors/http-error.js';
import QueueTicket from './queue-ticket.model.js';
import { getKolkataServiceDate } from './service-date.js';

const staffTicketFields =
  'serviceDate tokenNumber status registeredAt calledAt completedAt createdAt updatedAt';

function presentStaffTicket(ticket) {
  return {
    id: String(ticket._id),
    serviceDate: ticket.serviceDate,
    tokenNumber: ticket.tokenNumber,
    status: ticket.status,
    registeredAt: ticket.registeredAt,
    calledAt: ticket.calledAt,
    completedAt: ticket.completedAt,
    patient: ticket.patient
      ? {
          name: ticket.patient.name,
          age: ticket.patient.age,
          phone: ticket.patient.phone,
        }
      : null,
  };
}

function staffTicketQuery(query) {
  return query
    .select(staffTicketFields)
    .populate('patient', 'name age phone');
}

export async function getQueueEstimate(serviceDate, tokenNumber) {
  const [waitingAhead, activeConsultations] = await Promise.all([
    QueueTicket.countDocuments({
      serviceDate,
      status: 'waiting',
      tokenNumber: { $lt: tokenNumber },
    }),
    QueueTicket.countDocuments({ serviceDate, status: 'called' }),
  ]);
  const averageMinutes = getAverageConsultationMinutes();

  return {
    queuePosition: waitingAhead + 1,
    estimatedWaitMinutes: (waitingAhead + activeConsultations) * averageMinutes,
  };
}

export async function getTrackingStatus(trackingId) {
  const trackingIdHash = createHash('sha256').update(trackingId).digest('hex');
  const ticket = await QueueTicket.findOne({ trackingIdHash })
    .select('tokenNumber serviceDate status')
    .lean();

  if (!ticket) {
    throw new HttpError(404, 'QUEUE_TICKET_NOT_FOUND', 'Queue ticket not found.');
  }

  const estimate =
    ticket.status === 'waiting'
      ? await getQueueEstimate(ticket.serviceDate, ticket.tokenNumber)
      : { queuePosition: null, estimatedWaitMinutes: null };

  return {
    tokenNumber: ticket.tokenNumber,
    serviceDate: ticket.serviceDate,
    status: ticket.status,
    ...estimate,
  };
}

export async function getTodayQueue() {
  const serviceDate = getKolkataServiceDate();
  const tickets = await staffTicketQuery(
    QueueTicket.find({ serviceDate }).sort({ tokenNumber: 1 }),
  ).lean();

  return {
    serviceDate,
    queue: tickets.map(presentStaffTicket),
  };
}

export async function callNextPatient() {
  const serviceDate = getKolkataServiceDate();
  const activeTicket = await QueueTicket.exists({
    serviceDate,
    status: 'called',
  });

  if (activeTicket) {
    throw new HttpError(
      409,
      'ACTIVE_CONSULTATION',
      'A consultation is already active.',
    );
  }

  try {
    const ticket = await staffTicketQuery(
      QueueTicket.findOneAndUpdate(
        { serviceDate, status: 'waiting' },
        { $set: { status: 'called', calledAt: new Date() } },
        {
          returnDocument: 'after',
          runValidators: true,
          sort: { tokenNumber: 1 },
        },
      ),
    ).lean();

    if (ticket) {
      return presentStaffTicket(ticket);
    }
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }

    throw new HttpError(
      409,
      'ACTIVE_CONSULTATION',
      'A consultation is already active.',
    );
  }

  if (
    await QueueTicket.exists({
      serviceDate,
      status: 'called',
    })
  ) {
    throw new HttpError(
      409,
      'ACTIVE_CONSULTATION',
      'A consultation is already active.',
    );
  }

  throw new HttpError(409, 'EMPTY_QUEUE', 'There are no waiting patients.');
}

export async function transitionCalledTicket(ticketId, nextStatus) {
  const serviceDate = getKolkataServiceDate();
  const update = {
    status: nextStatus,
    ...(nextStatus === 'completed' ? { completedAt: new Date() } : {}),
  };
  const ticket = await staffTicketQuery(
    QueueTicket.findOneAndUpdate(
      { _id: ticketId, serviceDate, status: 'called' },
      { $set: update },
      { returnDocument: 'after', runValidators: true },
    ),
  ).lean();

  if (ticket) {
    return presentStaffTicket(ticket);
  }

  const existingTicket = await QueueTicket.exists({ _id: ticketId, serviceDate });
  if (!existingTicket) {
    throw new HttpError(404, 'QUEUE_TICKET_NOT_FOUND', 'Queue ticket not found.');
  }

  throw new HttpError(
    409,
    'INVALID_STATUS_TRANSITION',
    'Only a called ticket can be completed or skipped.',
  );
}

