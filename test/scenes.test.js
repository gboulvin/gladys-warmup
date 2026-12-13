import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS, THERMOSTATS_WIDGET } from '../src/widgets.js';
import { Sync } from '../src/sync.js';
import { WarmupClient } from '../src/warmup.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

function setup() {
  const gladys = createFakeGladys();
  const fetchImpl = fakeFetch();
  const warmup = new WarmupClient({ fetchImpl });
  warmup.configure({ email: 'a@b.c', password: 'x' });
  const sync = new Sync(gladys, warmup);
  const config = normalizeConfig();
  return {
    gladys,
    fetchImpl,
    warmup,
    sync,
    config,
    device: gladys.externalIds('thermostat', 'SN123').device,
  };
}

const lastRequest = (fetchImpl) =>
  fetchImpl.calls.filter((c) => c.body.request).at(-1).body.request;

test('set_target_temperature holds a fixed temperature and returns declared outputs', async () => {
  const ctx = setup();
  const outputs = await SCENE_ACTIONS.set_target_temperature(ctx.gladys, {
    ...ctx,
    fields: { device: ctx.device, temperature: 22 },
  });
  assert.equal(lastRequest(ctx.fetchImpl).fixed.fixedTemp, '220');
  const declared = manifest.scene_actions
    .find((a) => a.key === 'set_target_temperature')
    .outputs.map((o) => o.key);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key), key);
});

test('set_override defaults to one hour', async () => {
  const ctx = setup();
  await SCENE_ACTIONS.set_override(ctx.gladys, {
    ...ctx,
    fields: { device: ctx.device, temperature: 25 },
  });
  const request = lastRequest(ctx.fetchImpl);
  assert.equal(request.method, 'setOverride');
  assert.equal(request.temp, '250');
});

test('set_schedule and set_location_mode call Warmup', async () => {
  const ctx = setup();
  await SCENE_ACTIONS.set_schedule(ctx.gladys, { ...ctx, fields: { device: ctx.device } });
  assert.equal(lastRequest(ctx.fetchImpl).roomMode, 'prog');
  await SCENE_ACTIONS.set_location_mode(ctx.gladys, {
    ...ctx,
    fields: { device: ctx.device, mode: 'off' },
  });
  assert.equal(lastRequest(ctx.fetchImpl).values.locMode, 'off');
});

test('an unknown thermostat or mode fails the action', async () => {
  const ctx = setup();
  await assert.rejects(
    SCENE_ACTIONS.set_schedule(ctx.gladys, { ...ctx, fields: { device: 'nope' } }),
  );
  await assert.rejects(
    SCENE_ACTIONS.set_location_mode(ctx.gladys, {
      ...ctx,
      fields: { device: ctx.device, mode: 'x' },
    }),
  );
});

test('the widget content is valid and references published features', async () => {
  const ctx = setup();
  await ctx.sync.refresh();
  const content = await WIDGETS[THERMOSTATS_WIDGET].get(ctx.gladys, ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  const tile = content.components.find((c) => c.type === 'value');
  assert.equal(
    tile.device_feature,
    ctx.gladys.externalIds('thermostat', 'SN123').feature('temperature'),
  );
});

test('the widget is valid without any thermostat', async () => {
  const ctx = setup();
  assert.deepEqual(
    validateWidgetContent(await WIDGETS[THERMOSTATS_WIDGET].get(ctx.gladys, ctx)),
    [],
  );
});

test('the widget refresh button re-reads Warmup; other actions are refused', async () => {
  const ctx = setup();
  await WIDGETS[THERMOSTATS_WIDGET].action(ctx.gladys, { ...ctx, actionKey: 'refresh' });
  assert.equal(ctx.warmup.rooms.length, 1);
  await assert.rejects(WIDGETS[THERMOSTATS_WIDGET].action(ctx.gladys, { ...ctx, actionKey: 'x' }));
});
