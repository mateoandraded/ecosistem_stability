# EcoValle

EcoValle nació en **2024** como un proyecto de **Matemáticas Discretas** en la **Escuela Superior Politécnica del Litoral (ESPOL)**. Su objetivo es enseñar a estudiantes, de forma intuitiva y con una interfaz interactiva, cómo funcionan los modelos predictivos y cómo se aprende a partir de ejemplos en machine learning.

La pregunta del juego es sencilla: **¿qué tan probable es que todas las especies sigan presentes al día 40?** Puedes cambiar el ecosistema, comparar tu intuición con la predicción y ver qué ocurre en la simulación.

**[Ver la presentación con el video integrado](https://mateoandraded.github.io/ecosistem_stability/proyecto.html)** · **[Jugar EcoValle](https://mateoandraded.github.io/ecosistem_stability/)**

## El prototipo de 2024

El primer prototipo mostraba el ecosistema como un mapa de relaciones. Cada punto era una especie y cada flecha indicaba quién se alimentaba de quién. Podías agregar especies, cambiar sus relaciones y pedirle a una red neuronal que evaluara el escenario. El video original muestra esa primera idea en acción.

[Ver el video original en YouTube](https://www.youtube.com/watch?v=RWOF3fjCQJU)

## Cómo se juega hoy

En el valle, los animales se mueven, buscan comida, huyen y pueden reproducirse. Puedes agregar especies desde el tablero o abrir el **Laboratorio** para editar sus relaciones y ver cómo cambian sus poblaciones.

Prueba **Rescate del conejo**. Coloca una zanahoria cerca del conejo y observa qué ocurre con el paso de los días. Luego abre el panel **Modelo GNN** y elige **Simular 30 partidas**. El porcentaje del modelo es una estimación hecha al inicio. Las 30 partidas muestran con qué frecuencia sobrevivieron todas las especies al repetir el mismo escenario.

![EcoValle con el tablero, las especies y los controles](docs/media/ecovalle.jpg)

![Laboratorio de EcoValle con la red trófica y la gráfica de poblaciones](docs/media/laboratorio.jpg)

## Cómo aprende la GNN

Una **red neuronal de grafos**, o **GNN**, aprende de ejemplos en los que las conexiones importan. Pensemos en un conejo. Para entender sus posibilidades de sobrevivir, ayuda saber cuántos conejos hay, cuánto alimento tienen cerca y qué depredadores pueden cazarlos.

1. **Mira a los vecinos.** Cada especie empieza con su grupo trófico y su población inicial. La red reúne por separado la información del alimento y la de los depredadores, usando el peso de cada relación. También recibe señales sobre la distancia y los recursos disponibles.
2. **Resume el ecosistema.** La misma transformación se aplica a cada especie. Luego se promedian esas representaciones y se produce un valor entre 0 y 1 para el escenario completo.
3. **Aprende con partidas simuladas.** Cada ejemplo de entrenamiento se juega tres veces. Si todas las especies sobreviven en dos partidas, la etiqueta de ese ejemplo es $2/3$. La red ajusta sus parámetros para acercar su estimación a esas etiquetas.

## Las matemáticas, paso a paso

### 1. Qué representan las flechas

El ecosistema es un grafo dirigido $G=(V,E,W)$. Los vértices $V$ son las especies. Una flecha $i\to j$ en $E$ indica que la especie $i$ consume a la especie $j$. La matriz $W$ registra el peso $w_{ij}$ de cada flecha.

Un consumidor con hambre compara recursos con la puntuación $\lVert \mathbf x_a-\mathbf x_b\rVert^2/w_{ij}$. Busca el recurso con la puntuación más baja. Cuando llega a menos de 4 unidades, $w_{ij}$ también es la probabilidad de que su intento de alimentarse tenga éxito.

### 2. Cómo vuelve a crecer una planta

Sea $B^-$ la biomasa que queda después del consumo. Durante ese turno, la planta recupera una parte de su biomasa según esta regla.

$$
B_{\mathrm{siguiente}}=B^-+0.045B^-\left(1-\frac{B^-}{200}\right)
$$

El factor entre paréntesis se hace pequeño cuando la biomasa se acerca a 200, la capacidad del modelo. Si quedan 100 unidades después del consumo, se recuperan 2,25 en ese turno.

### 3. Cómo cambia la población animal

Cada animal pierde energía al avanzar el tiempo y la recupera al comer. Si llega a cero, muere. Para un animal que ya tiene la edad y la energía necesarias, la probabilidad de tener una cría baja a medida que crece su población:

$$
p_{\mathrm{nac}}=0.18\max\left(0,1-\frac{N_i}{K_i}\right)
$$

Aquí $N_i$ es la población de su especie y $K_i$ es el límite reproductivo del escenario, que es 12 para herbívoros y 3 para carnívoros. Por ejemplo, con 6 herbívoros, un individuo que cumple las condiciones tiene un 9 % de probabilidad de reproducirse en ese turno.

### 4. Cómo se obtiene la predicción

Si $z_i$ reúne la información de la especie $i$ y de sus vecinos, la red transforma ese vector en $h_i$. El promedio $\bar h$ resume el grafo y la función sigmoide $\sigma$ convierte ese resumen en una estimación entre 0 y 1.

$$
h_i=\tanh(Az_i+b),\qquad
\bar h=\frac{1}{|V|}\sum_{i\in V}h_i,\qquad
\hat p=\sigma(u^\top\bar h+c)
$$

En una partida, el resultado $Y$ vale 1 si todas las especies conservan al menos una unidad al día 40 y 0 en los demás casos. Con 30 partidas, la frecuencia observada se calcula así.

$$
\hat p_{30}=\frac{1}{30}\sum_{r=1}^{30}Y_r
$$

Si hay coexistencia en 18 de 30 partidas, la frecuencia observada es 60 %. Puedes ponerla al lado de la estimación de la GNN y ver cuánto se acercan.

### Qué se midió

La evaluación usó 600 escenarios sintéticos separados del entrenamiento, con tres partidas por escenario. En esas 1.800 partidas, la GNN tuvo **90,33 % de acierto** y un **error de Brier de 0,068**. El error de Brier promedia $(\hat p-Y)^2$, así que una cifra más baja indica que las estimaciones se acercaron más a los resultados. Una referencia que siempre usaba la frecuencia media del entrenamiento obtuvo 0,181. Estas cifras describen el simulador educativo y su horizonte de 40 días.


