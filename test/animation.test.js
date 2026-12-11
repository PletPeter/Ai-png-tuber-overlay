'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const net = require('node:net');
const WebSocket = require('ws');

let serverProcess;
let baseUrl;
let socket;

async function reservePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, attempts = 50) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`server did not start at ${url}`);
}

async function openWebSocket(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

async function post(path, body) {
  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function waitForMessage(ws, predicate, timeoutMs = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.off('message', onMessage);
      reject(new Error('timed out waiting for WebSocket message'));
    }, timeoutMs);

    function onMessage(raw) {
      const message = JSON.parse(raw.toString());
      if (!predicate(message)) return;
      clearTimeout(timer);
      ws.off('message', onMessage);
      resolve(message);
    }

    ws.on('message', onMessage);
  });
}

test.before(async () => {
  const placeholders = spawnSync(process.execPath, ['generate-placeholders.js'], {
    cwd: process.cwd(),
    encoding: 'utf8',
  });
  assert.equal(placeholders.status, 0, placeholders.stderr || placeholders.stdout);

  const port = await reservePort();
  baseUrl = `http://127.0.0.1:${port}`;
  serverProcess = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });

  await waitForServer(`${baseUrl}/api/emotes`);
  socket = await openWebSocket(`ws://127.0.0.1:${port}`);
});

test.beforeEach(async () => {
  const modelResponse = await post('/api/models/select', { model: 'test' });
  assert.equal(modelResponse.status, 200);
  const releaseResponse = await post('/api/emote/release', {});
  assert.equal(releaseResponse.status, 200);
});

test.after(async () => {
  if (socket) socket.close();
  if (serverProcess && serverProcess.exitCode === null) {
    serverProcess.kill('SIGTERM');
    await new Promise(resolve => serverProcess.once('exit', resolve));
  }
});

test('hold emote fires a trigger and release animation', async () => {
  const triggerMessage = waitForMessage(
    socket,
    message => message.type === 'emote' && message.action === 'trigger',
  );
  const triggerResponse = await post('/api/emote/trigger', { name: 'test_hold' });

  assert.equal(triggerResponse.status, 200);
  const triggerBody = await triggerResponse.json();
  assert.equal(triggerBody.emote.emoteType, 2);
  assert.equal(triggerBody.emote.name, 'test_hold');

  const triggered = await triggerMessage;
  assert.equal(triggered.action, 'trigger');
  assert.equal(triggered.name, 'test_hold');
  assert.equal(triggered.emote.emoteType, 2);

  const releaseMessage = waitForMessage(
    socket,
    message => message.type === 'emote' && message.action === 'release',
  );
  const releaseResponse = await post('/api/emote/release', {});

  assert.equal(releaseResponse.status, 200);
  assert.deepEqual(await releaseResponse.json(), { success: true });
  assert.equal((await releaseMessage).action, 'release');
});

test('one-shot emote fires a trigger animation', async () => {
  const triggerMessage = waitForMessage(
    socket,
    message => message.type === 'emote'
      && message.action === 'trigger'
      && message.name === 'test_one_shot',
  );
  const triggerResponse = await post('/api/emote/trigger', { name: 'test_one_shot' });

  assert.equal(triggerResponse.status, 200);
  const triggerBody = await triggerResponse.json();
  assert.equal(triggerBody.emote.emoteType, 1);
  assert.ok(triggerBody.emote.files.animation);

  const triggered = await triggerMessage;
  assert.equal(triggered.action, 'trigger');
  assert.equal(triggered.name, 'test_one_shot');
  assert.equal(triggered.emote.emoteType, 1);
});

test('sub-one-shot animation fires inside a hold emote', async () => {
  await post('/api/emote/trigger', { name: 'test_hold' });

  const subMessage = waitForMessage(
    socket,
    message => message.type === 'emote'
      && message.action === 'sub'
      && message.sub?.name === 'test_sub',
  );
  const subResponse = await post('/api/emote/sub', { name: 'test_sub' });

  assert.equal(subResponse.status, 200);
  const subBody = await subResponse.json();
  assert.equal(subBody.sub.name, 'test_sub');
  assert.equal(subBody.subAction, 'fire');
  assert.deepEqual(subBody.activeSubPath, []);
  assert.ok(subBody.sub.files.animation);

  const triggered = await subMessage;
  assert.equal(triggered.action, 'sub');
  assert.equal(triggered.subAction, 'fire');
  assert.equal(triggered.parentEmote, 'test_hold');
  assert.equal(triggered.sub.name, 'test_sub');

  await post('/api/emote/release', {});
});

test('held sub-animation fires inside a hold emote', async () => {
  await post('/api/emote/trigger', { name: 'test_hold' });

  const activateMessage = waitForMessage(
    socket,
    message => message.type === 'emote'
      && message.action === 'sub'
      && message.sub?.name === 'test_inner_hold',
  );
  const activateResponse = await post('/api/emote/sub', { name: 'test_inner_hold' });

  assert.equal(activateResponse.status, 200);
  const activateBody = await activateResponse.json();
  assert.equal(activateBody.sub.name, 'test_inner_hold');
  assert.equal(activateBody.subAction, 'activate');
  assert.deepEqual(activateBody.activeSubPath, ['test_inner_hold']);
  assert.ok(activateBody.sub.files.animation);
  assert.ok(activateBody.sub.files.idle);
  assert.ok(activateBody.sub.files.outro);

  const activated = await activateMessage;
  assert.equal(activated.action, 'sub');
  assert.equal(activated.subAction, 'activate');
  assert.deepEqual(activated.activeSubPath, ['test_inner_hold']);
  assert.equal(activated.parentEmote, 'test_hold');
  assert.equal(activated.sub.name, 'test_inner_hold');

  const releaseMessage = waitForMessage(
    socket,
    message => message.type === 'emote'
      && message.action === 'sub'
      && message.sub?.name === 'test_inner_hold',
  );
  const releaseResponse = await post('/api/emote/sub', { name: 'test_inner_hold' });
  assert.equal(releaseResponse.status, 200);
  const releaseBody = await releaseResponse.json();
  assert.equal(releaseBody.subAction, 'deactivate');
  assert.deepEqual(releaseBody.activeSubPath, []);

  const released = await releaseMessage;
  assert.equal(released.action, 'sub');
  assert.equal(released.subAction, 'deactivate');
  assert.deepEqual(released.activeSubPath, []);
  assert.equal(released.sub.name, 'test_inner_hold');

  await post('/api/emote/release', {});
});

test('sub-animation rejects a missing name', async () => {
  const response = await post('/api/emote/sub', {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'sub-animation name required' });
});

test('sub-animation rejects triggering without an active hold', async () => {
  await post('/api/emote/release', {});
  const response = await post('/api/emote/sub', { name: 'test_sub' });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'no emote is active' });
});

test('sub-animation rejects an unknown sub inside a hold', async () => {
  await post('/api/emote/trigger', { name: 'test_hold' });
  const response = await post('/api/emote/sub', { name: 'does_not_exist' });

  assert.equal(response.status, 404);
  assert.deepEqual(
    await response.json(),
    { error: "sub-animation 'does_not_exist' not found at path ''" },
  );

  await post('/api/emote/release', {});
});

test('trigger rejects a missing emote name', async () => {
  const response = await post('/api/emote/trigger', {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'emote name required' });
});

test('trigger rejects an unknown emote', async () => {
  const response = await post('/api/emote/trigger', { name: 'does_not_exist' });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "emote 'does_not_exist' not found" });
});
