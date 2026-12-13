import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Sync } from '../src/sync.js';
import { WarmupClient } from '../src/warmup.js';
import { fakeFetch, graphqlPayload } from './helpers.js';

function setup() {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch();
  const warmup = new WarmupClient({ fetchImpl });
  warmup.configure({ email: 'a@b.c', password: 'x' });
  let time = 1_000_000;
  const sync = new Sync(gladys, warmup, { now: () => time });
  return { gladys, fetchImpl, sync, advance: (ms) => (time += ms) };
}

const reads = (fetchImpl) => fetchImpl.calls.filter((c) => c.url.endsWith('/graphql')).length;

test('a read publishes the states of the thermostat', async () => {
  const { gladys, sync } = setup();
  assert.equal(await sync.refresh(), true);
  const id = gladys.externalIds('thermostat', 'SN123').feature('temperature');
  assert.equal(gladys.fake.lastState(id), 19.5);
  assert.equal(
    gladys.fake.lastState(gladys.externalIds('thermostat', 'SN123').feature('schedule')),
    1,
  );
});

test('polls inside the refresh interval share the last read', async () => {
  const { fetchImpl, sync, advance } = setup();
  await sync.refresh({ pollFrequency: 300 });
  advance(60_000);
  assert.equal(await sync.refresh({ pollFrequency: 300 }), false);
  advance(250_000);
  assert.equal(await sync.refresh({ pollFrequency: 300 }), true);
  assert.equal(reads(fetchImpl), 2);
});

test('concurrent polls make a single request', async () => {
  const { fetchImpl, sync } = setup();
  await Promise.all([sync.refresh(), sync.refresh(), sync.refresh()]);
  assert.equal(reads(fetchImpl), 1);
});

test('mode_changed fires on a change, not on the first read nor on a repeat', async () => {
  const { gladys, fetchImpl, sync } = setup();
  await sync.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read is not an event');
  await sync.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'same mode');

  fetchImpl.payload = graphqlPayload();
  fetchImpl.payload.data.user.allLocations[0].rooms[0].runModeInt = 4;
  await sync.refresh({ force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, 'mode_changed');
  assert.equal(data.mode, 'frost');
  assert.equal(data.previous_mode, 'schedule');
  assert.equal(data.device, gladys.externalIds('thermostat', 'SN123').device);
});
