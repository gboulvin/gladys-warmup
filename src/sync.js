// -----------------------------------------------------------------------------
// Keeps Gladys in step with the Warmup cloud.
//
// One read of the account serves every thermostat, so the polls of all the
// devices (Gladys sends one per device) share a single request, made at most
// every `poll_frequency` seconds. Each read publishes the states and fires the
// `mode_changed` scene trigger when a thermostat switched mode since the last
// read (a change seen on the first read is not an event).
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { MODE_CHANGED_TRIGGER, deviceExternalId, publishRoom } from './devices/thermostat.js';

// Gladys' poll ticks drift by a few ms: a read due within the next half-minute
// runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Sync {
  constructor(gladys, warmup, { logger, now = () => Date.now() } = {}) {
    this.gladys = gladys;
    this.warmup = warmup;
    this.logger = logger;
    this.now = now;
    this.lastRead = undefined;
    this.modes = new Map();
    this.pending = null;
  }

  /** Read the account when due (or `force`), then publish. Resolves `true` if read. */
  async refresh({ force = false, pollFrequency = 300 } = {}) {
    if (this.pending) return this.pending;
    const due =
      this.lastRead === undefined ||
      this.now() - this.lastRead >= pollFrequency * 1000 - POLL_TOLERANCE_MS;
    if (!force && !due) return false;
    this.pending = this.#read().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  async #read() {
    const rooms = await this.warmup.refresh();
    this.lastRead = this.now();
    for (const room of rooms) {
      await publishRoom(this.gladys, room);
      await this.#fireModeChange(room);
    }
    return true;
  }

  async #fireModeChange(room) {
    const previous = this.modes.get(room.serial);
    this.modes.set(room.serial, room.runMode);
    if (previous === undefined || previous === room.runMode) return;
    try {
      // Flat data; only keys declared in the trigger's fields/variables are kept.
      await this.gladys.publishSceneEvent(MODE_CHANGED_TRIGGER, {
        device: deviceExternalId(this.gladys, room),
        mode: room.runMode,
        previous_mode: previous,
        target_temperature: room.targetTemperature,
        temperature: room.currentTemperature,
      });
    } catch (err) {
      this.logger?.error('mode_changed publication failed', err);
    }
  }
}
