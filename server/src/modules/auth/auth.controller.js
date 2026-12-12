import { loginStaff, toPublicStaff } from './auth.service.js';

export async function login(request, response) {
  const result = await loginStaff(request.validatedBody);
  return response.status(200).json(result);
}

export function getCurrentStaff(request, response) {
  return response.status(200).json({
    staff: toPublicStaff(request.staff),
  });
}
