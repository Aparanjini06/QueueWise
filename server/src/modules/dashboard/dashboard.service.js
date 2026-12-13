import DailyCounter from '../queue/daily-counter.model.js';
import QueueTicket from '../queue/queue-ticket.model.js';
import { getKolkataServiceDate } from '../queue/service-date.js';

export async function getDashboardStats() {
  const serviceDate = getKolkataServiceDate();
  const [totalRegistrations, waiting, called, completed, skipped, counter] =
    await Promise.all([
      QueueTicket.countDocuments({ serviceDate }),
      QueueTicket.countDocuments({ serviceDate, status: 'waiting' }),
      QueueTicket.countDocuments({ serviceDate, status: 'called' }),
      QueueTicket.countDocuments({ serviceDate, status: 'completed' }),
      QueueTicket.countDocuments({ serviceDate, status: 'skipped' }),
      DailyCounter.findOne({ serviceDate }).select('lastIssuedTokenNumber').lean(),
    ]);

  return {
    serviceDate,
    totalRegistrations,
    waiting,
    called,
    completed,
    skipped,
    currentToken: counter?.lastIssuedTokenNumber ?? 0,
  };
}
