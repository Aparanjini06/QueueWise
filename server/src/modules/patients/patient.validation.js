import { z } from 'zod';

const phonePattern = /^\+?[1-9]\d{6,14}$/;

const registrationSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    age: z.number().int().min(0).max(120),
    phone: z
      .string()
      .transform((value) => value.replace(/[\s().-]/g, ''))
      .refine((value) => phonePattern.test(value), {
        message: 'Enter a valid phone number.',
      }),
  })
  .strict();

export function validateRegistration(request, _response, next) {
  const result = registrationSchema.safeParse(request.body);

  if (!result.success) {
    return next(result.error);
  }

  request.validatedBody = result.data;
  return next();
}
