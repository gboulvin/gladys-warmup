// -----------------------------------------------------------------------------
// Device type: WARMUP 4IE THERMOSTAT (one Gladys device per thermostat).
//
// Features: target temperature (command), room temperature, floor and air
// temperatures (sensors), and a "schedule" switch (on = follow the weekly
// programme, off = hold a fixed temperature).
//
// The external id is built from the thermostat serial number, which Warmup
// never changes: renaming a room does not create a new device.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'thermostat';

export const FEATURE = {
  TARGET: 'target-temperature',
  TEMPERATURE: 'temperature',
  FLOOR: 'floor-temperature',
  AIR: 'air-temperature',
  SCHEDULE: 'schedule',
};

// Scene trigger key, as declared in the manifest. Keys are forever.
export const MODE_CHANGED_TRIGGER = 'mode_changed';

const HEARTBEAT_MS = 30 * 60 * 1000;

export function deviceExternalId(gladys, room) {
  return gladys.externalIds(DEVICE_TYPE, room.serial).device;
}

export function buildDevice(gladys, room) {
  const ids = gladys.externalIds(DEVICE_TYPE, room.serial);
  const temperature = (key, name, read_only, extra = {}) => ({
    name,
    external_id: ids.feature(key),
    unit: DEVICE_FEATURE_UNITS.CELSIUS,
    min: 0,
    max: 100,
    read_only,
    has_feedback: false,
    keep_history: true,
    ...extra,
  });
  return {
    name: room.roomName,
    external_id: ids.device,
    // Gladys asks for a read once a minute at most; the slower interval of the
    // config is applied by src/sync.js.
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      temperature(FEATURE.TARGET, 'Target temperature', false, {
        category: DEVICE_FEATURE_CATEGORIES.THERMOSTAT,
        type: DEVICE_FEATURE_TYPES.THERMOSTAT.TARGET_TEMPERATURE,
        min: room.minTemperature || 5,
        max: room.maxTemperature || 35,
        has_feedback: true,
      }),
      temperature(FEATURE.TEMPERATURE, 'Temperature', true, {
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      }),
      temperature(FEATURE.FLOOR, 'Floor temperature', true, {
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      }),
      temperature(FEATURE.AIR, 'Air temperature', true, {
        category: DEVICE_FEATURE_CATEGORIES.TEMPERATURE_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
      }),
      {
        name: 'Schedule mode',
        external_id: ids.feature(FEATURE.SCHEDULE),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
    ],
  };
}

/** The states Gladys should hold for a thermostat reading. */
export function roomStates(gladys, room) {
  const ids = gladys.externalIds(DEVICE_TYPE, room.serial);
  return [
    [FEATURE.TARGET, room.targetTemperature],
    [FEATURE.TEMPERATURE, room.currentTemperature],
    [FEATURE.FLOOR, room.floorTemperature],
    [FEATURE.AIR, room.airTemperature],
    [FEATURE.SCHEDULE, room.runMode === 'schedule' ? 1 : 0],
  ].map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

/** Publish a reading; unchanged values are only re-sent every 30 minutes. */
export function publishRoom(gladys, room) {
  return gladys.publishChangedStates(roomStates(gladys, room), { heartbeat: HEARTBEAT_MS });
}

/**
 * Run a user command from Gladys on a thermostat.
 * Resolves once Warmup accepted it; the caller re-reads the account after.
 */
export async function setValue(warmup, room, featureExternalId, value) {
  if (featureExternalId.endsWith(`:${FEATURE.TARGET}`)) {
    await warmup.setFixedTemperature(room, value);
  } else if (featureExternalId.endsWith(`:${FEATURE.SCHEDULE}`)) {
    if (value === 1) {
      await warmup.setSchedule(room);
    } else {
      await warmup.setFixedTemperature(room, room.fixedTemperature || room.targetTemperature);
    }
  } else {
    throw new Error(`Feature ${featureExternalId} is read-only`);
  }
}
