import {
  callNextPatient,
  getTodayQueue,
  getTrackingStatus,
  transitionCalledTicket,
} from './queue.service.js';

export async function getStatus(request, response) {
  const status = await getTrackingStatus(request.validatedParams.trackingId);
  return response.status(200).json(status);
}

export async function getToday(request, response) {
  const result = await getTodayQueue();
  return response.status(200).json(result);
}

export async function callNext(_request, response) {
  const ticket = await callNextPatient();
  return response.status(200).json({ ticket });
}

export async function complete(request, response) {
  const ticket = await transitionCalledTicket(
    request.validatedParams.id,
    'completed',
  );
  return response.status(200).json({ ticket });
}

export async function skip(request, response) {
  const ticket = await transitionCalledTicket(
    request.validatedParams.id,
    'skipped',
  );
  return response.status(200).json({ ticket });
}

