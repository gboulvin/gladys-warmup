import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WarmupClient, WarmupError, parseRooms } from '../src/warmup.js';
import { fakeFetch, graphqlPayload } from './helpers.js';

const account = { email: 'a@b.c', password: 'secret' };

test('parseRooms converts tenths of a degree and maps the run mode', () => {
  const [room] = parseRooms(graphqlPayload());
  assert.equal(room.serial, 'SN123');
  assert.equal(room.roomName, 'Bathroom');
  assert.equal(room.currentTemperature, 19.5);
  assert.equal(room.targetTemperature, 21);
  assert.equal(room.floorTemperature, 25.5);
  assert.equal(room.minTemperature, 5);
  assert.equal(room.runMode, 'schedule');
  assert.equal(room.heatingTarget, 'floor');
});

test('refresh logs in once, then reads the account', async () => {
  const fetchImpl = fakeFetch();
  const client = new WarmupClient({ fetchImpl });
  client.configure(account);
  const rooms = await client.refresh();
  await client.refresh();
  assert.equal(rooms.length, 1);
  assert.equal(fetchImpl.calls.filter((c) => c.url.endsWith('/login')).length, 1);
  assert.equal(fetchImpl.calls.at(-1).headers['warmup-authorization'], 'tok');
});

test('a refused login is an authentication error', async () => {
  const client = new WarmupClient({ fetchImpl: fakeFetch({ loginStatus: 401 }) });
  client.configure(account);
  await assert.rejects(client.refresh(), (err) => err instanceof WarmupError && err.authentication);
});

test('refresh without credentials fails without any request', async () => {
  const fetchImpl = fakeFetch();
  const client = new WarmupClient({ fetchImpl });
  await assert.rejects(client.refresh(), (err) => err.authentication);
  assert.equal(fetchImpl.calls.length, 0);
});

test('commands carry the room, the three-digit temperature and the session', async () => {
  const fetchImpl = fakeFetch();
  const client = new WarmupClient({ fetchImpl });
  client.configure(account);
  const [room] = await client.refresh();

  await client.setFixedTemperature(room, 21.5);
  assert.deepEqual(fetchImpl.calls.at(-1).body.request, {
    method: 'setProgramme',
    roomId: 'room1',
    roomMode: 'fixed',
    fixed: { fixedTemp: '215' },
  });
  assert.equal(fetchImpl.calls.at(-1).body.account.token, 'tok');

  await client.setSchedule(room);
  assert.equal(fetchImpl.calls.at(-1).body.request.roomMode, 'prog');

  await client.setOverride(room, 5, 90, new Date(2026, 0, 1, 10, 30));
  const override = fetchImpl.calls.at(-1).body.request;
  assert.equal(override.temp, '050');
  assert.equal(override.until, '12:00');
  assert.deepEqual(override.rooms, ['room1']);

  await client.setLocationMode(room, 'frost');
  assert.equal(fetchImpl.calls.at(-1).body.request.values.locMode, 'frost');
  assert.equal(fetchImpl.calls.at(-1).body.request.values.locId, 'loc1');
});
