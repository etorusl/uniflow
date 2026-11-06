import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JWT } from 'google-auth-library';
import {
  FcmService,
  classifyPushResponse,
  validAndroidToken,
} from '../../dist/modules/notifications/fcm.service.js';

const address = 'test-device-token:for-uniflow-Android123';

test('only accept device tokens and keep external delivery disabled without FCM', async () => {
  assert.equal(validAndroidToken(address), true);
  for (const invalid of [
    'ExponentPushToken[uniflow]',
    'https://example.invalid/path',
    'a'.repeat(1025),
  ])
    assert.equal(validAndroidToken(invalid), false);
  const service = new FcmService({});
  assert.equal(service.available(), false);
  assert.equal((await service.send(address, {})).status, 'disabled');
});

test('FCM errors distinguish expired registrations from retryable and permanent failures', () => {
  assert.equal(classifyPushResponse(200).status, 'sent');
  assert.equal(classifyPushResponse(404, 'UNREGISTERED').status, 'invalid');
  assert.equal(classifyPushResponse(404).status, 'failed');
  assert.equal(classifyPushResponse(429).status, 'retry');
  assert.equal(classifyPushResponse(503).status, 'retry');
});

test('FCM sends a task link to the configured project without following redirects', async (context) => {
  context.mock.method(JWT.prototype, 'getAccessToken', async () => ({ token: 'test-token' }));
  const send = context.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response(null, { status: 307, headers: { location: 'https://example.invalid/' } }),
  );
  const service = new FcmService({
    FCM_PROJECT_ID: 'test-project',
    FCM_CLIENT_EMAIL: 'test@example.invalid',
    FCM_PRIVATE_KEY: 'test-key',
  });
  const result = await service.send(address, {
    title: 'UniFlow',
    body: 'Напоминание о дедлайне',
    path: '/tasks?taskId=test-id',
    tag: 'test',
    ttlSeconds: 30,
    kind: 'PERSONAL',
    taskId: 'test-id',
    groupId: null,
  });
  assert.equal(result.status, 'failed');
  assert.equal(send.mock.callCount(), 1);
  const [url, init] = send.mock.calls[0].arguments;
  assert.equal(url, 'https://fcm.googleapis.com/v1/projects/test-project/messages:send');
  assert.equal(init.redirect, 'manual');
  assert.equal(new Headers(init.headers).get('authorization'), 'Bearer test-token');
  const { message } = JSON.parse(init.body);
  assert.equal(message.token, address);
  assert.equal(message.android.ttl, '30s');
  assert.equal(message.android.notification.channel_id, 'deadlines');
  assert.deepEqual(message.data, {
    path: '/tasks?taskId=test-id',
    kind: 'PERSONAL',
    taskId: 'test-id',
  });
});
