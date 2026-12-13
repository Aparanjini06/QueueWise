import { z } from 'zod';

const trackingIdSchema = z.object({
  trackingId: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
const ticketIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i),
});

export function validateTrackingId(request, _response, next) {
  const result = trackingIdSchema.safeParse(request.params);

  if (!result.success) {
    return next(result.error);
  }

  request.validatedParams = result.data;
  return next();
}

export function validateTicketId(request, _response, next) {
  const result = ticketIdSchema.safeParse(request.params);

  if (!result.success) {
    return next(result.error);
  }

  request.validatedParams = result.data;
  return next();
}
