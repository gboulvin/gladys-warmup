// -----------------------------------------------------------------------------
// Device registry: the thermostats come from the Warmup account, not from a
// static list, so the helpers take the rooms read by the client.
// -----------------------------------------------------------------------------

import { MODE_CHANGED_TRIGGER, buildDevice, deviceExternalId } from './thermostat.js';

// Every scene trigger key the integration fires: each one must be declared in
// the manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = [MODE_CHANGED_TRIGGER];

/** Discovery payload for Gladys: one device per thermostat. */
export function buildDiscoveredDevices(gladys, rooms) {
  return rooms.map((room) => buildDevice(gladys, room));
}

/** Find the thermostat of a Gladys device (or external_id) among the rooms. */
export function findRoom(gladys, rooms, device) {
  const externalId = typeof device === 'string' ? device : device.external_id;
  return rooms.find((room) => deviceExternalId(gladys, room) === externalId);
}
