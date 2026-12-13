import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices, findRoom } from '../src/devices/index.js';
import { FEATURE, setValue } from '../src/devices/thermostat.js';
import { WarmupClient, parseRooms } from '../src/warmup.js';
import { fakeFetch, graphqlPayload } from './helpers.js';

const rooms = parseRooms(graphqlPayload());

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, rooms));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.equal(gladys.fake.discoveredDevices[0].name, 'Bathroom');
});

test('the external id comes from the serial number, not the room name', () => {
  const gladys = createFakeGladys();
  const renamed = [{ ...rooms[0], roomName: 'Spa' }];
  assert.equal(
    buildDiscoveredDevices(gladys, renamed)[0].external_id,
    buildDiscoveredDevices(gladys, rooms)[0].external_id,
  );
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, rooms)) {
    for (const feature of device.features) {
      assert.ok(feature.name, 'name');
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
      assert.ok(feature.min <= feature.max);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  }
});

test('findRoom resolves a device or an external id', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, rooms);
  assert.equal(findRoom(gladys, rooms, device).serial, 'SN123');
  assert.equal(findRoom(gladys, rooms, device.external_id).serial, 'SN123');
  assert.equal(findRoom(gladys, rooms, 'nope'), undefined);
});

async function clientWithRoom() {
  const fetchImpl = fakeFetch();
  const client = new WarmupClient({ fetchImpl });
  client.configure({ email: 'a@b.c', password: 'x' });
  const [room] = await client.refresh();
  return { fetchImpl, client, room };
}

test('setValue sends the target temperature', async () => {
  const { fetchImpl, client, room } = await clientWithRoom();
  await setValue(client, room, `x:${FEATURE.TARGET}`, 22);
  assert.equal(fetchImpl.calls.at(-1).body.request.fixed.fixedTemp, '220');
});

test('setValue switches the schedule on and off', async () => {
  const { fetchImpl, client, room } = await clientWithRoom();
  await setValue(client, room, `x:${FEATURE.SCHEDULE}`, 1);
  assert.equal(fetchImpl.calls.at(-1).body.request.roomMode, 'prog');
  await setValue(client, room, `x:${FEATURE.SCHEDULE}`, 0);
  assert.equal(fetchImpl.calls.at(-1).body.request.roomMode, 'fixed');
});

test('setValue refuses a read-only feature', async () => {
  const { client, room } = await clientWithRoom();
  await assert.rejects(setValue(client, room, `x:${FEATURE.TEMPERATURE}`, 1));
});
