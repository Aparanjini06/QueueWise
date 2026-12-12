import { HttpError } from '../errors/http-error.js';

export function authorizeRoles(...allowedRoles) {
  return function authorizeRole(request, _response, next) {
    if (!request.staff) {
      return next(
        new HttpError(
          401,
          'AUTHENTICATION_REQUIRED',
          'Authentication required.',
        ),
      );
    }

    if (!allowedRoles.includes(request.staff.role)) {
      return next(new HttpError(403, 'FORBIDDEN', 'Access denied.'));
    }

    return next();
  };
}
