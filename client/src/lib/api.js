import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1', timeout: 10000 });

export function errorText(error) {
  const body = error.response?.data?.error;
  if (body?.fields) return body.fields.map((f) => `${f.field}: ${f.message}`).join('. ');
  return body?.message || 'Cannot reach the server. Check that the API is running and try again.';
}
