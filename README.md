# EcoValle

Elige «Rescate del conejo», selecciona la carta de zanahoria y colócala junto al conejo. Pulsa reproducir para comprobar si llegan todos al día 40. Cada día equivale a un paso del simulador.

Al colocar un consumidor, se conecta al alimento vivo más cercano del nivel inferior. Las especies vecinas del nivel superior que carecen de alimento se conectan a la nueva especie. Las ediciones reinician el tiempo. Desde Laboratorio puedes personalizar todas las conexiones y volver al valle.

Simulador educativo de redes tróficas y redes neuronales de grafos. [Abrir laboratorio](https://mateoandraded.github.io/ecosistem_stability/).

Reconstrucción del proyecto de Matemáticas Discretas presentado en [Proyecto de discretas en 10 minutos](https://www.youtube.com/watch?v=RWOF3fjCQJU). La versión web usa React, TypeScript y Vite. Tanto la dinámica como la inferencia se ejecutan en el navegador.

## Ejecutar

Requiere Node.js 24.

```sh
npm ci
npm run dev
```

`npm run build` valida TypeScript y crea el sitio estático en `dist/`. GitHub Actions publica ese directorio en Pages desde `main`.

## Modelo

- `src/eco.ts` define la dinámica determinista. Los productores crecen con capacidad de carga. Los consumidores obtienen energía de sus presas y tienen mortalidad basal y dependiente de la densidad. Cada presa pierde como máximo la población disponible en el paso.
- Una arista va del consumidor a su alimento. Su peso multiplica la intensidad del consumo. Todas las interacciones se calculan a partir del mismo estado antes de actualizar las poblaciones.
- `src/gnn.ts` agrega mensajes ponderados de vecinos entrantes y salientes, los combina con el grupo trófico y la población inicial de cada especie, aplica una capa compartida y promedia las representaciones para clasificar el grafo.
- La etiqueta significa que todas las especies siguen presentes al paso 40 bajo estas reglas. El umbral de extinción es 1 individuo. El puntaje de la GNN es una salida sigmoide sin calibración estadística.
- `npm run train` reproduce el entrenamiento con semilla fija y genera `src/model.json`. Se usan 4.000 grafos sintéticos para entrenar con pesos inversos a la frecuencia de clase, 1.000 para elegir el umbral según F1 y 1.000 para la prueba final. El archivo incluye precisión, recall, F1, exactitud, matriz de confusión y referencia de clase mayoritaria.
- El editor admite topologías que exceden las del generador de entrenamiento. El resultado de la simulación permite contrastar cada predicción. Las constantes son didácticas y la evaluación utiliza datos sintéticos.
- Las etiquetas manuales se guardan en el navegador. El entrenamiento reproducible usa las etiquetas generadas por la simulación.

## Pruebas

```sh
npx playwright install chromium
npm run build
npm test
```

