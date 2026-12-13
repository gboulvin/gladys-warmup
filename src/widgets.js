// -----------------------------------------------------------------------------
// Dashboard widget: the thermostats at a glance. Declared in the manifest
// `widgets`, registered by index.js with onWidgetGet / onWidgetAction.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/thermostat.js';

export const THERMOSTATS_WIDGET = 'thermostats';

const MODE_LABELS = {
  off: { en: 'Off', fr: 'Éteint', de: 'Aus', es: 'Apagado' },
  schedule: { en: 'Schedule', fr: 'Programme', de: 'Zeitplan', es: 'Programa' },
  override: { en: 'Override', fr: 'Dérogation', de: 'Übersteuerung', es: 'Anulación' },
  fixed: { en: 'Fixed', fr: 'Fixe', de: 'Fest', es: 'Fija' },
  frost: { en: 'Frost protection', fr: 'Hors-gel', de: 'Frostschutz', es: 'Antihielo' },
  away: { en: 'Away', fr: 'Absent', de: 'Abwesend', es: 'Ausente' },
  unknown: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
};

const MODE_COLORS = {
  off: WIDGET_COLORS.NEUTRAL,
  schedule: WIDGET_COLORS.SUCCESS,
  override: WIDGET_COLORS.WARNING,
  fixed: WIDGET_COLORS.INFO,
  frost: WIDGET_COLORS.INFO,
  away: WIDGET_COLORS.NEUTRAL,
};

const ACTIONS = { REFRESH: 'refresh' };

export const WIDGETS = {
  [THERMOSTATS_WIDGET]: {
    async get(gladys, { warmup }) {
      const rooms = warmup.rooms;
      if (rooms.length === 0) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'No thermostat yet. Check the account in the configuration.',
                fr: "Aucun thermostat pour l'instant. Vérifiez le compte dans la configuration.",
                de: 'Noch kein Thermostat. Prüfen Sie das Konto in der Konfiguration.',
                es: 'Aún no hay termostatos. Revise la cuenta en la configuración.',
              },
            },
          ],
        };
      }
      return {
        ttl_seconds: 300,
        components: [
          // Live tiles follow the published states over the core's real-time path.
          ...rooms.slice(0, 6).map((room) => ({
            type: 'value',
            label: room.roomName,
            icon: 'thermometer',
            device_feature: gladys
              .externalIds('thermostat', room.serial)
              .feature(FEATURE.TEMPERATURE),
          })),
          {
            type: 'status',
            items: rooms.slice(0, 6).map((room) => ({
              label: room.roomName,
              icon: 'flame',
              value: MODE_LABELS[room.runMode] ?? MODE_LABELS.unknown,
              color: MODE_COLORS[room.runMode] ?? WIDGET_COLORS.NEUTRAL,
            })),
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, sync, config }) {
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await sync.refresh({ force: true, pollFrequency: config.poll_frequency });
      return {
        en: 'Thermostats refreshed.',
        fr: 'Thermostats rafraîchis.',
        de: 'Thermostate aktualisiert.',
        es: 'Termostatos actualizados.',
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
