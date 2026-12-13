// -----------------------------------------------------------------------------
// Entry point of the Warmup integration for Gladys.
//
// Wires the SDK to the Warmup client (src/warmup.js): discovery of the
// thermostats of the account, polling, commands, scene actions and widget.
// Handlers are registered BEFORE connect(). The SDK reads GLADYS_HOST_API_URL,
// GLADYS_INTEGRATION_TOKEN and GLADYS_INTEGRATION_SELECTOR from the container.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, findRoom } from './src/devices/index.js';
import { setValue } from './src/devices/thermostat.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { Sync } from './src/sync.js';
import { WarmupClient } from './src/warmup.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const warmup = new WarmupClient();
const sync = new Sync(gladys, warmup, { logger });

let config = normalizeConfig();

const context = (extra = {}) => ({ warmup, sync, config, ...extra });

// Log in and read the account, then publish the thermostats. Reports the
// application-level status shown in the Configuration screen.
async function connectToWarmup() {
  warmup.configure(config);
  if (!warmup.hasCredentials) {
    await gladys.setConnectionStatus(false, {
      en: 'Enter your My Warmup e-mail and password.',
      fr: 'Saisissez l’e-mail et le mot de passe de My Warmup.',
      de: 'Geben Sie E-Mail und Passwort von My Warmup ein.',
      es: 'Introduzca el correo y la contraseña de My Warmup.',
    });
    return;
  }
  try {
    await sync.refresh({ force: true, pollFrequency: config.poll_frequency });
    await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, warmup.rooms));
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log the credentials: only the error message.
    logger.error(`Warmup connection failed: ${err.message}`);
    await gladys.setConnectionStatus(
      false,
      err.authentication
        ? {
            en: 'Warmup refused the e-mail or password.',
            fr: 'Warmup a refusé l’e-mail ou le mot de passe.',
            de: 'Warmup hat E-Mail oder Passwort abgelehnt.',
            es: 'Warmup rechazó el correo o la contraseña.',
          }
        : {
            en: 'The Warmup cloud is unreachable, retrying.',
            fr: 'Le cloud Warmup est injoignable, nouvelle tentative.',
            de: 'Die Warmup-Cloud ist nicht erreichbar, neuer Versuch.',
            es: 'La nube de Warmup no responde, reintentando.',
          },
    );
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  if (warmup.rooms.length === 0 && warmup.hasCredentials) {
    await sync.refresh({ force: true, pollFrequency: config.poll_frequency });
  }
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, warmup.rooms));
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  const room = findRoom(gladys, warmup.rooms, device);
  if (!room) throw new Error(`Unknown thermostat ${device.external_id}`);
  await setValue(warmup, room, feature.external_id, value);
  await sync.refresh({ force: true, pollFrequency: config.poll_frequency });
});

// Gladys polls every device once a minute; the Sync class shares one read.
gladys.onPoll(async () => {
  if (!warmup.hasCredentials) return;
  await sync.refresh({ pollFrequency: config.poll_frequency });
});

// Manifest action: the "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  warmup.configure(config);
  await warmup.login();
  const rooms = await warmup.refresh();
  return {
    en: `Connected: ${rooms.length} thermostat(s) found.`,
    fr: `Connecté : ${rooms.length} thermostat(s) trouvé(s).`,
    de: `Verbunden: ${rooms.length} Thermostat(e) gefunden.`,
    es: `Conectado: ${rooms.length} termostato(s) encontrado(s).`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, context({ fields })));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, context(request)));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, context({ actionKey, params, settings })),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await connectToWarmup();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await connectToWarmup();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Warmup integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
