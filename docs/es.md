# Warmup

Termostatos de suelo radiante Warmup 4IE: temperatura, consigna, modo y programa

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Warmup** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**, introduzca el correo y la contraseña de su cuenta [My Warmup](https://my.warmup.com/login) y guarde. **Probar la conexión** comprueba las credenciales. Los termostatos se controlan a través de la nube de Warmup (no hay API local), así que hace falta conexión a internet. El intervalo de actualización es de 5 minutos por defecto (mínimo 1 minuto).

## Uso

En la pestaña **Descubrimiento**, añada sus termostatos. Cada uno ofrece:

- una **temperatura de consigna** modificable (mantiene una temperatura fija);
- la **temperatura** de la habitación, la del **suelo** y la del **aire**;
- un interruptor de **modo programa**: activado sigue el programa semanal, desactivado mantiene una temperatura fija.

El programa semanal se edita en la aplicación My Warmup.

## Escenas y paneles

**Disparador** — _Modo del termostato cambiado_: se dispara cuando un termostato cambia de modo (programa, anulación, antihielo, apagado...). Filtro por termostato o nuevo modo; variables: `mode`, `previous_mode`, `target_temperature`, `temperature`.

**Acciones** — _Fijar una temperatura_, _Anular durante un tiempo_ (temporal, luego vuelve al modo anterior), _Seguir el programa_, _Antihielo o apagado_ (afecta a todos los termostatos del mismo lugar).

**Widget** — _Termostatos_: temperatura y modo de cada termostato, con un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-warmup/issues). Esta integración no está afiliada a Warmup.
