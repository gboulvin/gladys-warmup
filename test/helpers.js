// Fixtures: a Warmup GraphQL answer and a fake fetch, so no test hits the network.
export function graphqlPayload(overrides = {}) {
  return {
    status: 'success',
    data: {
      user: {
        allLocations: [
          {
            id: 'loc1',
            name: 'Home',
            rooms: [
              {
                id: 'room1',
                roomName: 'Bathroom',
                runModeInt: 1,
                targetTemp: '210',
                currentTemp: '195',
                awayTemp: '150',
                comfortTemp: '210',
                cost: '0',
                energy: '0',
                fixedTemp: '200',
                overrideTemp: '0',
                overrideDur: '0',
                roomModeInt: 1,
                sleepTemp: '170',
                thermostat4ies: [
                  {
                    id: 't1',
                    deviceSN: 'SN123',
                    minTemp: '50',
                    maxTemp: '300',
                    airTemp: '201',
                    floor1Temp: '255',
                    floor2Temp: '0',
                    heatingTargetInt: 0,
                    ...overrides,
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  };
}

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

/** Fake fetch answering the login, the read and the commands; records calls. */
export function fakeFetch({ payload = graphqlPayload(), loginStatus = 200 } = {}) {
  const calls = [];
  const impl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, headers: init.headers, body });
    if (url.endsWith('/login')) {
      return loginStatus === 200 ? json({ response: { token: 'tok' } }) : json({}, loginStatus);
    }
    if (url.endsWith('/graphql')) return json(impl.payload);
    return json({ status: { result: 'success' } });
  };
  impl.payload = payload;
  impl.calls = calls;
  return impl;
}
