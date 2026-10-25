import { createHash } from 'node:crypto';

export const SESSION_DAYS = 30;
export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
