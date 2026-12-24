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

## Modelo espacial

Cada partida dura 40 días con seis turnos por día. El motor calcula la trayectoria al iniciar la partida para permitir pausa y retroceso. Nueva partida cambia la semilla. Reiniciar reproduce la trayectoria. El menú Modelo GNN permite comparar 30 semillas sobre la misma configuración.

Cada animal tiene posición, edad, energía y orientación. El orden de actualización se sortea en cada turno. Una amenaza cercana activa la huida. Si hay hambre, el consumidor busca el recurso con menor distancia al cuadrado dividida por el peso de la arista. Dentro del radio de captura, ese peso indica la probabilidad de éxito por intento. El consumo reduce la biomasa vegetal o retira a la presa. La energía baja en cada turno. Al agotarse, el animal muere.

Las plantas siguen el crecimiento logístico discreto B' = B + 0,045 B (1 − B/200) después del consumo. Los animales maduros con suficiente energía pueden producir una cría con probabilidad 0,18 (1 − N/K) por turno activo si N < K. K vale 12 para herbívoros y 3 para carnívoros. Es una regla individual simplificada sin emparejamiento. Los parámetros tienen fines didácticos.

## Predicción y evaluación

La GNN recibe el grafo inicial. Agrega mensajes ponderados entrantes y salientes e incorpora la proximidad entre parcelas, la presión de depredación y los recursos por individuo. Una capa compartida y el promedio de los nodos producen una estimación de coexistencia al día 40.

El comando npm run train genera 2.600 escenarios para entrenamiento, 600 para validación y 600 para prueba. Usa tres semillas por escenario y entrena con entropía cruzada sobre la proporción de partidas con coexistencia. El umbral se elige por F1 en validación. El archivo src/model.json contiene las métricas de prueba por partida y el error de Brier frente a la prevalencia de entrenamiento. Las tres réplicas de un escenario pertenecen al mismo conjunto.

El generador usa de una a tres especies por nivel y conexiones entre niveles adyacentes. Las redes personalizadas pueden exceder esa distribución. La coexistencia a 40 días mide persistencia a corto plazo. La estabilidad a largo plazo y la validez ecológica requieren otras pruebas. Las etiquetas manuales se guardan localmente.

## Pruebas

```sh
npx playwright install chromium
npm run build
npm test
```

