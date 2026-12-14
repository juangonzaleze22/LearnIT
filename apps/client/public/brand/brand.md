# LearnIt — guía rápida de marca

## Idea

El isotipo une una **burbuja de conversación** y un **libro abierto**: aprender inglés hablando. La página crema representa la escucha y el contexto; la coral, la participación activa. La chispa dorada marca el momento en que una idea se convierte en una respuesta.

## Archivos

- `learnit-symbol.svg`: isotipo sin contenedor, para fondos claros o ilustraciones.
- `learnit-app-icon.svg`: símbolo sobre el tile violeta; maestro del favicon y launcher.
- `learnit-logo-horizontal.svg`: lockup principal para cabeceras y comunicación.
- `learnit-logo-stacked.svg`: lockup vertical para portadas y formatos centrados.
- `learnit-symbol-mono.svg`: versión a una tinta; usa `currentColor`.

Los lockups incorporan Fredoka para que el wordmark se vea igual fuera de la aplicación. Su licencia SIL OFL está en `FREDOKA-LICENSE.txt`.

## Color y tipografía

| Rol                   | Color     |
| --------------------- | --------- |
| Violeta LearnIt       | `#6C5CE7` |
| Crema de página       | `#FFF8F0` |
| Coral de conversación | `#FF8A5B` |
| Chispa                | `#FFC94A` |
| Tinta del wordmark    | `#241E4E` |
| Trazos sobre coral    | `#7C342A` |

El wordmark usa **Fredoka SemiBold (600)** con tracking óptico cerrado. La interfaz continúa usando Nunito para texto funcional. El logo no cambia de color entre los temas claro y oscuro.

## Uso

- Deja alrededor del logo un espacio libre mínimo equivalente a **1/4 de la altura del isotipo**.
- Tamaño mínimo del lockup horizontal: **96 px** de ancho en digital.
- El isotipo puede usarse desde **16 px**; por debajo de 24 px, evita añadir texto o etiquetas.
- Sobre crema o blanco, usa el isotipo con contorno violeta. Sobre violeta, el contorno se integra con el fondo.
- En Android, no amplíes el foreground adaptativo: el símbolo ya ocupa el 61 % del lienzo para respetar la zona segura.
- No rotes, deformes, cambies la posición de la chispa, añadas degradados ni sustituyas los colores.
- No uses el lockup completo dentro del splash: ese archivo ya tiene su composición centrada.

## Regeneración

Los PNG, el ICO, los launchers y los splash son archivos generados. Después de modificar `apps/client/scripts/build-brand-assets.mjs`, ejecuta:

```sh
pnpm --filter @learnit/client brand:build
```

No edites los PNG manualmente; cualquier cambio se perdería en la siguiente generación.
