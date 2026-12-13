# Warmup

Warmup 4IE underfloor heating thermostats: temperature, setpoint, mode, schedules

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Warmup** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the e-mail and password of your [My Warmup](https://my.warmup.com/login) account, then save. Use **Test the connection** to check them. The thermostats are reached through the Warmup cloud (there is no local API), so an internet connection is required. The refresh interval defaults to 5 minutes (1 minute minimum).

## Usage

In the **Discovery** tab, add your thermostats. Each one provides:

- a **target temperature** you can change (it holds a fixed temperature);
- the **temperature** of the room, the **floor** temperature and the **air** temperature;
- a **schedule mode** switch: on follows the weekly schedule, off holds a fixed temperature.

The weekly schedule itself is edited in the My Warmup app.

## Scenes and dashboards

**Trigger** — _Thermostat mode changed_: fires when a thermostat switches mode (schedule, override, frost protection, off...). Filter by thermostat or new mode; variables: `mode`, `previous_mode`, `target_temperature`, `temperature`.

**Actions** — _Set a fixed temperature_, _Boost or lower for a while_ (temporary override, then back to the previous mode), _Follow the schedule_, _Frost protection or off_ (applies to every thermostat of the same location).

**Widget** — _Thermostats_: room temperature and mode of each thermostat, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-warmup/issues). This integration is not affiliated with Warmup.
