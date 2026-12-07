const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppHarness, member } = require('./test-support/app-harness');

const officeToken = 'synthetic-office-boundary-token-for-tests-only';

test('Office operator endpoints reject anonymous and ordinary member sessions', async t => {
  const app = await createAppHarness({ env: { OFFICE_TOKEN: officeToken } });
  t.after(() => app.close());
  app.seedUser(member('ordinary-member'));
  const memberToken = app.token('ordinary-member');

  const routes = [
    ['GET', '/office/status'],
    ['GET', '/office/setup'],
    ['GET', '/office/controls'],
    ['POST', '/office/controls/runtime.clean-stale-caches/execute'],
    ['GET', '/office/agents'],
    ['GET', '/office/analytics/geography'],
    ['GET', '/office/analytics/overview'],
    ['GET', '/office/analytics/requests'],
    ['GET', '/office/ai'],
    ['GET', '/office/ai/tools'],
    ['GET', '/office/ai/studio'],
    ['GET', '/office/frontend-files'],
    ['GET', '/office/feed-audit'],
    ['POST', '/office/deploy/api'],
  ];

  for (const [method, path] of routes) {
    const body = method === 'GET' ? undefined : {};
    const anonymous = await app.request(path, { method, ...(body ? { body } : {}) });
    assert.equal(anonymous.status, 401, `anonymous: ${method} ${path}`);

    const ordinaryMember = await app.request(path, {
      method,
      headers: { authorization: `Bearer ${memberToken}` },
      ...(body ? { body } : {}),
    });
    assert.equal(ordinaryMember.status, 401, `member session: ${method} ${path}`);

    const queryCredential = await app.request(`${path}${path.includes('?') ? '&' : '?'}token=${officeToken}`, {
      method,
      ...(body ? { body } : {}),
    });
    assert.equal(queryCredential.status, 401, `query credential: ${method} ${path}`);
  }
});

test('Office operator endpoints fail closed when the server token is not configured', async t => {
  const app = await createAppHarness({ env: { OFFICE_TOKEN: '' } });
  t.after(() => app.close());
  for (const path of ['/office/status', '/office/controls', '/office/ai', '/office/deploy/api']) {
    const response = await app.request(path, { headers: { 'x-office-token': officeToken } });
    assert.equal(response.status, 503, path);
  }
});

test('Office operator endpoints accept the dedicated Office credential, not a member token', async t => {
  const app = await createAppHarness({ connected: true, env: { OFFICE_TOKEN: officeToken } });
  t.after(() => app.close());
  for (const path of ['/office/status', '/office/controls', '/office/ai']) {
    const response = await app.request(path, { headers: { 'x-office-token': officeToken } });
    assert.notEqual(response.status, 401, path);
    assert.notEqual(response.status, 503, path);
  }
});


test('Pip Media Studio is not exposed as a public member feature', async t => {
  const app = await createAppHarness({ connected: true, env: { OFFICE_TOKEN: officeToken, PIP_STUDIO_API_KEY: 'synthetic-pip-media-key-for-tests-only' } });
  t.after(() => app.close());
  app.seedUser(member('pip-member', { plan: 'pro' }));
  const memberToken = app.token('pip-member');
  for (const [method, path] of [
    ['GET', '/pip/studio'],
    ['POST', '/pip/studio/projects'],
    ['POST', '/pip/studio/content-draft'],
  ]) {
    const response = await app.request(path, {
      method,
      headers: { authorization: `Bearer ${memberToken}` },
      ...(method === 'POST' ? { body: {} } : {}),
    });
    assert.equal(response.status, 404, `${method} ${path}`);
  }
});

test('Pip Media Studio server integration remains credential-gated', async t => {
  const app = await createAppHarness({ connected: true, env: { OFFICE_TOKEN: officeToken, PIP_STUDIO_API_KEY: 'synthetic-pip-media-key-for-tests-only' } });
  t.after(() => app.close());
  const response = await app.request('/api/pip/studio');
  assert.equal(response.status, 401);
});
