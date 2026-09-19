import { createApiClient } from '@uniflow/api-client';
import { readSessionToken } from './session-storage';

export const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(
  /\/$/,
  '',
);
export const api = createApiClient(apiBaseUrl);
export async function apiRequestHeaders(): Promise<Record<string, string>> {
  const token = await readSessionToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}
api.use({
  async onRequest({ request }) {
    for (const [name, value] of Object.entries(await apiRequestHeaders()))
      request.headers.set(name, value);
    return request;
  },
});
export function resultData<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (!result.response.ok || !result.data) {
    const error = result.error as { error?: { message?: string } } | undefined;
    throw new Error(error?.error?.message ?? 'Не удалось выполнить запрос. Попробуйте ещё раз.');
  }
  return result.data;
}
export function errorMessage(error: unknown) {
  return error instanceof Error && !/fetch|network|load failed/i.test(error.message)
    ? error.message
    : 'Не удалось связаться с UniFlow. Проверьте соединение.';
}
export function ensureSuccess(result: { response: Response; error?: unknown }) {
  if (!result.response.ok) {
    const error = result.error as { error?: { message?: string } } | undefined;
    throw new Error(error?.error?.message ?? 'Не удалось сохранить изменения.');
  }
}
