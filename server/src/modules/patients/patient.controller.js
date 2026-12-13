import { registerPatient } from './patient.service.js';

export async function register(request, response) {
  const registration = await registerPatient(request.validatedBody);
  return response.status(201).json(registration);
}
