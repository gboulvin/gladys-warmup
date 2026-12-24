# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-13

### Added

- Warmup 4IE thermostats read from the Warmup cloud: target temperature (settable), room, floor and air temperatures, and a schedule-mode switch.
- `mode_changed` scene trigger, four scene actions (fixed temperature, temporary override, follow the schedule, frost protection or off) and a `thermostats` dashboard widget.
- "Test the connection" button, documentation and manifest texts in English, French, German and Spanish, new cover image.

### Changed

- `@gladysassistant/integration-sdk` checked: already at the latest version (0.16.1).

### Removed

- The demo devices, Open-Meteo weather example and their tests from the template.

[Unreleased]: https://github.com/gboulvin/gladys-warmup/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-warmup/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-warmup/releases/tag/v1.1.0
