// -----------------------------------------------------------------------------
// Client of the Warmup cloud (the same API as the My Warmup app and the Home
// Assistant integration, https://github.com/ha-warmup/warmup).
//
// Warmup 4IE thermostats have no local API: everything goes through the cloud,
// so the manifest declares the `cloud` transport only. Reads use the GraphQL
// endpoint, commands the legacy "v1" endpoint.
//
// The app token below is not a secret of the user: it is the public token
// every Warmup app ships, and the Home Assistant integration uses it as well.
// The user's e-mail, password and session token are never logged.
//
// `fetchImpl` is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

const LOGIN_URL = 'https://apil.warmup.com/login';
const GRAPHQL_URL = 'https://apil.warmup.com/graphql';
const COMMAND_URL = 'https://api.warmup.com/apps/app/v1';
const APP_TOKEN = "HIBc*vAPbvc6gtL6xYvQNxjLW8nscZ72K,4k6ioUxo3dyAsd1QoCe96-'O3qy5Ai";
const APP_ID = 'WARMUP-APP-V001';
const REQUEST_TIMEOUT_MS = 20_000;

// `runModeInt` of a room: what the thermostat is doing right now.
export const RUN_MODES = {
  0: 'off',
  1: 'schedule',
  2: 'override',
  3: 'fixed',
  4: 'frost',
  5: 'away',
  6: 'flip',
  7: 'grad',
  8: 'relay',
};

const HEATING_TARGETS = { 0: 'floor', 1: 'air' };

const QUERY = `query QUERY{ user{ allLocations: locations { id name rooms{ id roomName runModeInt
  targetTemp currentTemp awayTemp comfortTemp cost energy fixedTemp overrideTemp overrideDur
  roomModeInt sleepTemp thermostat4ies { id deviceSN minTemp maxTemp airTemp floor1Temp floor2Temp
  heatingTargetInt } } } } }`.replace(/\s+/g, ' ');

export class WarmupError extends Error {
  constructor(message, { authentication = false } = {}) {
    super(message);
    this.name = 'WarmupError';
    this.authentication = authentication;
  }
}

// The API sends temperatures in tenths of a degree.
const tenths = (value) => Number(value) / 10;

function baseHeaders(userAgent) {
  return {
    accept: '*/*',
    'content-type': 'application/json',
    'app-version': '1.9.12',
    'user-agent': userAgent,
  };
}

/**
 * Flatten the GraphQL answer: one entry per thermostat (a room can hold
 * several), temperatures in degrees Celsius.
 */
export function parseRooms(payload) {
  const rooms = [];
  for (const location of payload?.data?.user?.allLocations ?? []) {
    for (const room of location.rooms ?? []) {
      for (const thermostat of room.thermostat4ies ?? []) {
        rooms.push({
          serial: String(thermostat.deviceSN),
          roomId: room.id,
          roomName: room.roomName,
          locationId: location.id,
          locationName: location.name,
          currentTemperature: tenths(room.currentTemp),
          targetTemperature: tenths(room.targetTemp),
          floorTemperature: tenths(thermostat.floor1Temp),
          airTemperature: tenths(thermostat.airTemp),
          minTemperature: tenths(thermostat.minTemp),
          maxTemperature: tenths(thermostat.maxTemp),
          fixedTemperature: tenths(room.fixedTemp),
          overrideTemperature: tenths(room.overrideTemp),
          overrideMinutes: Number(room.overrideDur) || 0,
          runMode: RUN_MODES[room.runModeInt] ?? 'unknown',
          heatingTarget: HEATING_TARGETS[thermostat.heatingTargetInt] ?? 'unknown',
        });
      }
    }
  }
  return rooms;
}

export class WarmupClient {
  constructor({ fetchImpl = globalThis.fetch } = {}) {
    this.fetch = fetchImpl;
    this.email = '';
    this.password = '';
    this.token = null;
    this.rooms = [];
  }

  /** Set the account; forgets the session when the credentials change. */
  configure({ email = '', password = '' } = {}) {
    if (email !== this.email || password !== this.password) {
      this.token = null;
    }
    this.email = email;
    this.password = password;
  }

  get hasCredentials() {
    return Boolean(this.email && this.password);
  }

  async #post(url, headers, body) {
    let response;
    try {
      response = await this.fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new WarmupError(`Warmup cloud unreachable: ${err.message}`);
    }
    if (response.status === 401 || response.status === 403) {
      this.token = null;
      throw new WarmupError('Warmup refused the credentials', { authentication: true });
    }
    if (!response.ok) {
      throw new WarmupError(`Warmup answered HTTP ${response.status}`);
    }
    return response.json();
  }

  async login() {
    if (!this.hasCredentials) {
      throw new WarmupError('E-mail and password are not configured', { authentication: true });
    }
    const payload = await this.#post(
      LOGIN_URL,
      { ...baseHeaders('WARMUP_API'), 'api-token': APP_TOKEN },
      {
        email: this.email,
        password: this.password,
        appId: APP_ID,
      },
    );
    const token = payload?.response?.token;
    if (!token) {
      throw new WarmupError('Warmup login failed', { authentication: true });
    }
    this.token = token;
  }

  async #ensureLogin() {
    if (!this.token) {
      await this.login();
    }
  }

  /** Read every thermostat of the account, and keep them in `this.rooms`. */
  async refresh() {
    await this.#ensureLogin();
    const headers = {
      ...baseHeaders('WARMUP_API'),
      'api-token': APP_TOKEN,
      'warmup-authorization': this.token,
    };
    let payload;
    try {
      payload = await this.#post(GRAPHQL_URL, headers, { query: QUERY });
    } catch (err) {
      // An expired session answers 401/403: log in again once.
      if (!err.authentication) throw err;
      await this.login();
      payload = await this.#post(
        GRAPHQL_URL,
        { ...headers, 'warmup-authorization': this.token },
        { query: QUERY },
      );
    }
    if (payload?.status !== 'success') {
      throw new WarmupError('Warmup refused the read');
    }
    this.rooms = parseRooms(payload);
    return this.rooms;
  }

  async #command(request) {
    await this.#ensureLogin();
    const payload = await this.#post(
      COMMAND_URL,
      { ...baseHeaders('WARMUP_APP'), 'app-token': APP_TOKEN },
      {
        account: { email: this.email, token: this.token },
        request,
      },
    );
    if (payload?.status?.result !== 'success') {
      throw new WarmupError(`Warmup refused ${request.method}`);
    }
  }

  /** Hold a fixed temperature (manual mode). */
  setFixedTemperature(room, temperature) {
    return this.#command({
      method: 'setProgramme',
      roomId: room.roomId,
      roomMode: 'fixed',
      fixed: { fixedTemp: tempCode(temperature) },
    });
  }

  /** Go back to the weekly schedule. */
  setSchedule(room) {
    return this.#command({ method: 'setProgramme', roomId: room.roomId, roomMode: 'prog' });
  }

  /** Temporary temperature for `minutes`, then back to the previous mode. */
  setOverride(room, temperature, minutes, now = new Date()) {
    const until = new Date(now.getTime() + minutes * 60_000);
    const hh = String(until.getHours()).padStart(2, '0');
    const mm = String(until.getMinutes()).padStart(2, '0');
    return this.#command({
      method: 'setOverride',
      rooms: [room.roomId],
      temp: tempCode(temperature),
      until: `${hh}:${mm}`,
      type: 3,
    });
  }

  /** Frost protection or off, for the whole location of the thermostat. */
  setLocationMode(room, mode) {
    return this.#command({
      method: 'setModes',
      values: {
        holEnd: '-',
        fixedTemp: '',
        holStart: '-',
        geoMode: '0',
        holTemp: '-',
        locId: room.locationId,
        locMode: mode,
      },
    });
  }
}

// Three digits, tenths of a degree: 21.5 -> "215".
function tempCode(temperature) {
  return String(Math.round(Number(temperature) * 10)).padStart(3, '0');
}
