import assert from 'node:assert/strict';

const BASE = 'http://127.0.0.1:8080/v1/projects/prepkart-test/databases/(default)/documents';

function fakeJwt(uid) {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ user_id: uid, sub: uid, aud: 'prepkart-test', iss: 'https://securetoken.google.com/prepkart-test' })).toString('base64url');
  return `${header}.${payload}.`;
}

async function req(method, path, uid, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (uid) headers.Authorization = `Bearer ${fakeJwt(uid)}`;
  return fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function main() {
  // 1. Unauthenticated read/write must be denied
  const unauthWrite = await req('PATCH', '/users/alice', null, { fields: { x: { integerValue: '1' } } });
  assert.equal(unauthWrite.status, 403);
  const unauthRead = await req('GET', '/users/alice', null);
  assert.equal(unauthRead.status, 403);

  // 2. Alice can write and read her own document
  const aliceWrite = await req('PATCH', '/users/alice', 'alice', { fields: { x: { integerValue: '1' } } });
  assert.equal(aliceWrite.status, 200);
  const aliceRead = await req('GET', '/users/alice', 'alice');
  assert.equal(aliceRead.status, 200);

  // 3. Bob cannot read or write Alice's document
  const bobRead = await req('GET', '/users/alice', 'bob');
  assert.equal(bobRead.status, 403);
  const bobWrite = await req('PATCH', '/users/alice', 'bob', { fields: { x: { integerValue: '2' } } });
  assert.equal(bobWrite.status, 403);

  // 4. Other collections are denied even when authenticated
  const otherWrite = await req('PATCH', '/other/doc1', 'alice', { fields: { x: { integerValue: '1' } } });
  assert.equal(otherWrite.status, 403);

  console.log('firestore rules tests passed');
}

main().catch((e) => { console.error(e); process.exit(1); });
