import { ZodError } from 'zod';
import { HttpError } from '../errors/http-error.js';

export function notFoundHandler(_request, _response, next) {
  next(new HttpError(404, 'NOT_FOUND', 'Resource not found.'));
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    return response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        fields: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
  }

  if (error?.type === 'entity.too.large') {
    return response.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' },
    });
  }

  const statusCode =
    error instanceof HttpError
      ? error.statusCode
      : Number.isInteger(error?.status) &&
          error.status >= 400 &&
          error.status < 500
        ? error.status
        : 500;
  const code =
    error instanceof HttpError
      ? error.code
      : statusCode === 400
        ? 'INVALID_REQUEST'
        : statusCode === 413
          ? 'PAYLOAD_TOO_LARGE'
          : 'INTERNAL_ERROR';
  const message =
    error instanceof HttpError
      ? error.message
      : statusCode === 400
        ? 'Invalid request.'
        : statusCode === 413
          ? 'Request body is too large.'
          : 'An unexpected error occurred.';

  if (statusCode >= 500) {
    console.error('Unhandled API error:', error?.name ?? 'UnknownError');
  }

  return response.status(statusCode).json({
    error: { code, message },
  });
}
