const DEFAULT_AVERAGE_CONSULTATION_MINUTES = 10;

export function getAverageConsultationMinutes(env = process.env) {
  const rawValue = env.AVERAGE_CONSULTATION_MINUTES;
  if (rawValue === undefined || rawValue === '') {
    return DEFAULT_AVERAGE_CONSULTATION_MINUTES;
  }

  const minutes = Number(rawValue);
  if (!Number.isSafeInteger(minutes) || minutes < 1) {
    throw new Error('AVERAGE_CONSULTATION_MINUTES must be a positive integer.');
  }

  return minutes;
}
