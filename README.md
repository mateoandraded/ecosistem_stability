# EcoValle

**[Jugar EcoValle](https://mateoandraded.github.io/ecosistem_stability/)**

EcoValle es un ecosistema espacial donde los animales buscan alimento, huyen, cazan y se reproducen. Cada partida plantea una pregunta medible. ¿Cuántas especies siguen presentes al finalizar el día 40?

![EcoValle con los animales, los controles y la gráfica de poblaciones](docs/media/ecovalle.jpg)

## Del prototipo al valle

[![Miniatura de Proyecto de discretas en 10 minutos](https://i.ytimg.com/vi/RWOF3fjCQJU/hqdefault.jpg)](https://www.youtube.com/watch?v=RWOF3fjCQJU)

*La miniatura abre el video original. Estas dos capturas muestran la red trófica y la evaluación de coexistencia en el primer prototipo.*

| Red trófica inicial | Evaluación del prototipo |
| --- | --- |
| [![Grafo del prototipo original](docs/media/prototipo-red.jpg)](https://www.youtube.com/watch?v=RWOF3fjCQJU&t=40s) | [![Interfaz y evaluación del primer simulador](docs/media/prototipo.jpg)](https://www.youtube.com/watch?v=RWOF3fjCQJU&t=138s) |

## La red trófica

El estado inicial es un grafo dirigido y ponderado $G=(V,E,W)$. Cada vértice $v_i$ representa una especie. La arista $i\to j$ significa que $i$ consume a $j$. Su peso $w_{ij}\in(0,1]$ mide la preferencia de búsqueda y la probabilidad de éxito por intento dentro del radio de captura. En la matriz $W$, una entrada cero indica que esa relación está ausente.

![Laboratorio integrado al juego con vértices numerados y pesos de las aristas del conejo](docs/media/laboratorio.jpg)

## Dinámica espacial y demográfica

Cada día contiene seis turnos. Cada animal tiene posición $\mathbf{x}_a$, orientación $\theta_a$, energía $e_a$ y edad. En un turno activo, su posición cambia en la dirección de su movimiento.

$$
\mathbf{x}_a(t+1)=\operatorname{clip}_{\Omega}\bigl(\mathbf{x}_a(t)+s_a(\cos\theta_a,\sin\theta_a)\bigr)
$$

El dominio recorta el desplazamiento a los límites del mapa. Cuando la energía cae a 64 o menos, el animal busca el recurso disponible que minimiza $\|\mathbf{x}_a-\mathbf{x}_b\|^2/w_{ij}$. Una amenaza activa a menos de 13 unidades tiene prioridad y provoca la huida. Si el recurso está a menos de 4 unidades, el intento de consumo tiene éxito con probabilidad $w_{ij}$. Cada turno cuesta 0,83 de energía a un herbívoro o 0,53 a un carnívoro. Consumir una planta aporta 41 de energía y capturar un animal aporta 48. La energía máxima es 108. Si se agota, el animal muere.

**Biomasa vegetal.** Sea $B_j(t)$ la biomasa de una planta y $C_j(t)$ el consumo durante el turno. Primero se resta el consumo y luego se aplica crecimiento logístico discreto a la biomasa restante.

$$
B_j^-=\max(0,B_j(t)-C_j(t)),\qquad
B_j(t+1)=B_j^-+0.045 B_j^-\left(1-\frac{B_j^-}{200}\right)
$$

**Reproducción.** Un animal de al menos 30 turnos de edad, con energía de al menos 85 y disponible para actuar, puede tener una cría. El nacimiento cuesta 47 de energía a su progenitor. La probabilidad por turno disminuye conforme la población se acerca al límite reproductivo $K_i$, que vale 12 para herbívoros y 3 para carnívoros. La regla usa un solo progenitor.

$$
p_{\text{cría}}=0.18\max\left(0,1-\frac{N_i(t)}{K_i}\right)
$$

## Qué predice la GNN

La red estima la **probabilidad de coexistencia al día 40** desde la configuración inicial. Sea $S_i$ el número de animales de la especie $i$, o su biomasa si es una planta. Una trayectoria se etiqueta con $Y=1$ cuando todas las especies conservan al menos una unidad en el último día.

$$
Y=\prod_{i\in V}\mathbf{1}\{S_i(40)\geq 1\}
$$

Cada vértice empieza con su grupo trófico y $\log(1+S_i(0))/5$. Los mensajes de recursos y depredadores se agregan por separado. Se suman ponderados por arista y se aplica $\operatorname{asinh}$ componente a componente. La distancia inicial $d_{ij}$ entre parcelas también modula el acceso al alimento y la presión de depredación mediante $w_{ij}/(1+d_{ij}/40)$.

El vector $z_i$ reúne esos mensajes y las características de cada vértice. Una transformación compartida produce $h_i$, el promedio resume la red y una función sigmoide devuelve la estimación.

$$
h_i=\tanh(Az_i+b),\qquad
\bar h=\frac{1}{|V|}\sum_{i\in V}h_i,\qquad
\hat p=\frac{1}{1+\exp[-(u^\top\bar h+c)]}
$$

## Azar, Monte Carlo y evaluación

Las posiciones iniciales, el orden de los turnos, los encuentros y los nacimientos dependen de la semilla. **Nueva partida** cambia esa semilla. El botón **Simular 30 partidas** del panel GNN calcula la proporción empírica $\hat p_{30}=\sum_{r=1}^{30}Y_r/30$ para la configuración actual.

El entrenamiento usa tres semillas por escenario. El objetivo es la proporción de esas tres trayectorias con coexistencia y la pérdida es entropía cruzada binaria. Se usaron 2.600 escenarios de entrenamiento, 600 de validación y 600 de prueba. Todas las réplicas de un mismo escenario pertenecen al mismo conjunto.

| Métrica de prueba | Resultado |
| --- | ---: |
| Trayectorias | 1.800 |
| Exactitud | 90,33 % |
| F1 de coexistencia | 0,815 |
| Error de Brier | 0,068 |
| Error de Brier usando una probabilidad constante | 0,181 |

El error de Brier es el promedio de $(\hat p-Y)^2$. La referencia constante usa la frecuencia de coexistencia del entrenamiento. La coexistencia en un horizonte de 40 días mide persistencia a corto plazo. Tanto los parámetros del ecosistema como las trayectorias de evaluación son sintéticos.

