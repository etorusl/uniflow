import { Inject, Injectable } from '@nestjs/common';
import { JWT } from 'google-auth-library';
import { ENVIRONMENT, type Environment } from '../../infrastructure/environment.js';

export const validAndroidToken = (token: string) => /^[A-Za-z0-9_:.-]{20,1024}$/.test(token);

export interface PushMessage {
  title: string;
  body: string;
  path: string;
  tag: string;
  ttlSeconds: number;
  kind: 'PERSONAL' | 'GROUP';
  taskId: string;
  groupId: string | null;
}

export type PushResult =
  | { status: 'sent' }
  | { status: 'invalid' | 'retry' | 'failed' | 'unknown' | 'disabled'; reason: string };

export function classifyPushResponse(http: number, code?: string): PushResult {
  if (http >= 200 && http < 300) return { status: 'sent' };
  if (code === 'UNREGISTERED') return { status: 'invalid', reason: 'subscription_invalid' };
  if (http === 429 || (http >= 500 && http <= 599))
    return { status: 'retry', reason: `provider_${http}` };
  return { status: 'failed', reason: `provider_${http}` };
}

const FCM_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

@Injectable()
export class FcmService {
  private readonly fcm: { projectId: string; auth: JWT } | undefined;

  constructor(@Inject(ENVIRONMENT) env: Environment) {
    if (env.FCM_PROJECT_ID && env.FCM_CLIENT_EMAIL && env.FCM_PRIVATE_KEY)
      this.fcm = {
        projectId: env.FCM_PROJECT_ID,
        auth: new JWT({
          email: env.FCM_CLIENT_EMAIL,
          key: env.FCM_PRIVATE_KEY.replace(/\\n/g, '\n'),
          scopes: [FCM_SCOPE],
        }),
      };
  }

  available() {
    return !!this.fcm;
  }

  async send(address: string, message: PushMessage): Promise<PushResult> {
    if (!this.fcm) return { status: 'disabled', reason: 'android_disabled' };
    if (!validAndroidToken(address)) return { status: 'invalid', reason: 'subscription_invalid' };
    let token: string | null | undefined;
    try {
      token = (await this.fcm.auth.getAccessToken()).token;
    } catch {
      return { status: 'retry', reason: 'fcm_auth' };
    }
    if (!token) return { status: 'failed', reason: 'fcm_auth' };
    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(this.fcm.projectId)}/messages:send`;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          message: {
            token: address,
            notification: { title: message.title, body: message.body },
            data: {
              path: message.path,
              kind: message.kind,
              taskId: message.taskId,
              ...(message.groupId ? { groupId: message.groupId } : {}),
            },
            android: {
              ttl: `${message.ttlSeconds}s`,
              notification: { channel_id: 'deadlines', tag: message.tag },
            },
          },
        }),
        redirect: 'manual',
        signal: AbortSignal.timeout(8_000),
      });
      if (response.ok) {
        void response.body?.cancel().catch(() => undefined);
        return { status: 'sent' };
      }
      const details: unknown = await response.json().catch(() => null);
      const result = details as { error?: { details?: Array<{ errorCode?: string }> } } | null;
      const code = Array.isArray(result?.error?.details)
        ? result.error.details.find((detail) => detail?.errorCode === 'UNREGISTERED')?.errorCode
        : undefined;
      return classifyPushResponse(response.status, code);
    } catch {
      return { status: 'unknown', reason: 'network_outcome_unknown' };
    }
  }
}
