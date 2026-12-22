# MiGuitalele

Aplicación estática en español para buscar acordes cómodos de guitalele, afinado de grave a agudo **A D G C E A** (La Re Sol Do Mi La).

- **Mantener forma:** convierte el acorde de guitarra a su sonido real cinco semitonos superior y busca formas equivalentes cómodas; no obliga a copiar la digitación original.
- **Mantener tonalidad:** busca un acorde que suene igual que el original.
- Motor de búsqueda de digitaciones con límites ajustables de dedos, cuerdas, trastes y separación. Detecta cejillas que no pisan cuerdas abiertas y permite evitar el anular. Los acordes mantienen todas las notas distintas de su fórmula; pueden omitir duplicaciones. Por defecto exige fundamental en el bajo; se puede admitir inversiones.
- Preferencias personales: priorizar las seis cuerdas sin silencios y formas de Re menor, Mi mayor, Sol mayor y Do mayor, también desplazadas. Se pueden desactivar por separado.
- Canciones: entrada de una sucesión de acordes en español o americano (se admiten inversiones con /).
- Favoritos y ajustes almacenados localmente en el navegador; no se sincronizan entre dispositivos.
- Reproducción sintética orientativa. Los números de dedo son sugerencias heurísticas; comprueba comodidad y resonancia en el instrumento.

## Uso

Abrir index.html o servir la carpeta como sitio estático. No usa dependencias externas.

## Verificación

Ejecutar `node test.js` (Node.js). Comprueba las notas, cejillas, límites, inversión y transposición en 12 tonalidades y 19 fórmulas de acorde.

## Publicación

En Settings → Pages, elegir Deploy from a branch, rama main y carpeta /(root). Guardar.

