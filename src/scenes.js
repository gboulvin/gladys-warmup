// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Each is declared
// in the manifest `scene_actions` and handled here under the same `key`.
// Handlers receive RESOLVED fields, return the declared scalar `outputs`, and
// throw to fail this action only. They never fire scene events themselves.
// -----------------------------------------------------------------------------

import { findRoom } from './devices/index.js';

async function roomOf(gladys, { warmup, sync, config }, deviceId) {
  if (warmup.rooms.length === 0) {
    await sync.refresh({ force: true, pollFrequency: config.poll_frequency });
  }
  const room = findRoom(gladys, warmup.rooms, deviceId);
  if (!room) throw new Error(`Unknown thermostat: ${deviceId}`);
  return room;
}

// Re-read right after a command so Gladys shows the new state at once.
async function applied(ctx, room) {
  await ctx.sync.refresh({ force: true, pollFrequency: ctx.config.poll_frequency });
  const fresh = ctx.warmup.rooms.find((r) => r.serial === room.serial) ?? room;
  return { mode: fresh.runMode, target_temperature: fresh.targetTemperature };
}

export const SCENE_ACTIONS = {
  async set_target_temperature(gladys, ctx) {
    const { device, temperature } = ctx.fields;
    const room = await roomOf(gladys, ctx, device);
    await ctx.warmup.setFixedTemperature(room, temperature);
    return applied(ctx, room);
  },

  async set_override(gladys, ctx) {
    const { device, temperature, duration } = ctx.fields;
    const room = await roomOf(gladys, ctx, device);
    await ctx.warmup.setOverride(room, temperature, duration ?? 60);
    return applied(ctx, room);
  },

  async set_schedule(gladys, ctx) {
    const room = await roomOf(gladys, ctx, ctx.fields.device);
    await ctx.warmup.setSchedule(room);
    return applied(ctx, room);
  },

  async set_location_mode(gladys, ctx) {
    const { device, mode } = ctx.fields;
    if (!['frost', 'off'].includes(mode)) throw new Error(`Unknown mode: ${mode}`);
    const room = await roomOf(gladys, ctx, device);
    await ctx.warmup.setLocationMode(room, mode);
    return applied(ctx, room);
  },
};
