# Warmup

Warmup 4IE Fußbodenheizung: Temperatur, Solltemperatur, Modus und Zeitplan steuern

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Warmup** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**, geben Sie E-Mail und Passwort Ihres [My-Warmup](https://my.warmup.com/login)-Kontos ein und speichern Sie. Mit **Verbindung testen** prüfen Sie die Zugangsdaten. Die Thermostate werden über die Warmup-Cloud erreicht (es gibt keine lokale API), daher ist eine Internetverbindung nötig. Das Aktualisierungsintervall beträgt standardmäßig 5 Minuten (mindestens 1 Minute).

## Verwendung

Fügen Sie Ihre Thermostate im Tab **Erkennung** hinzu. Jedes bietet:

- eine änderbare **Solltemperatur** (sie hält eine feste Temperatur);
- die **Raum-**, die **Boden-** und die **Lufttemperatur**;
- einen Schalter **Zeitplanmodus**: an folgt dem Wochenplan, aus hält eine feste Temperatur.

Der Wochenplan selbst wird in der My-Warmup-App bearbeitet.

## Szenen und Dashboards

**Auslöser** — _Thermostat-Modus geändert_: wird ausgelöst, wenn ein Thermostat den Modus wechselt (Zeitplan, Übersteuerung, Frostschutz, aus...). Filter nach Thermostat oder neuem Modus; Variablen: `mode`, `previous_mode`, `target_temperature`, `temperature`.

**Aktionen** — _Feste Temperatur setzen_, _Zeitweise übersteuern_ (vorübergehend, danach vorheriger Modus), _Zeitplan verwenden_, _Frostschutz oder aus_ (gilt für alle Thermostate desselben Standorts).

**Widget** — _Thermostate_: Raumtemperatur und Modus jedes Thermostats, mit Aktualisieren-Schaltfläche.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-warmup/issues). Diese Integration steht in keiner Verbindung zu Warmup.
