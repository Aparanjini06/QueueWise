import { z } from 'zod';

const emailSchema = z.string().trim().toLowerCase().email().max(254);

const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1)
      .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, {
        message: 'Password is too long.',
      }),
  })
  .strict();

export function validateLogin(request, _response, next) {
  const result = loginSchema.safeParse(request.body);

  if (!result.success) {
    return next(result.error);
  }

  request.validatedBody = result.data;
  return next();
}

export { emailSchema };
