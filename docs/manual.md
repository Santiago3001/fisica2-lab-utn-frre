# Manual · Laboratorios de Física II

UTN · Facultad Regional Resistencia · Cátedra Física II — noviembre de 2026

La web [fisica2-lab-utn-frre.web.app](https://fisica2-lab-utn-frre.web.app) guía a cada grupo por los Trabajos de Laboratorio 1, 3 y 4 de Física II: muestra la teoría, recibe las mediciones, calcula y grafica los resultados, y genera el informe en PDF y la planilla Excel. Este manual explica la física de cada experiencia y cómo usar la página.

## Recorrido general

![Recorrido del grupo en ocho pasos](recorrido.png)

El grupo carga sus datos una vez y recibe un código; con ese código puede seguir desde otro dispositivo. Dentro de cada laboratorio, las mediciones se guardan solas mientras se escriben, y el informe PDF se descarga al final para que lo firme el profesor. La portada tiene además el contador de visitas y el botón «Calificá esta página».

## Datos del grupo y código de guardado

Antes de entrar a un laboratorio, el grupo carga sus datos una sola vez. Al guardarlos, la web crea un **código de grupo** (por ejemplo `2K1-G8-7QX4MP`) que sirve para recuperar todo desde cualquier celular o computadora.

| Campo | Obligatorio | Dónde aparece |
| --- | --- | --- |
| Carrera (Sistemas, Electromecánica o Química) | Sí | Encabezado del PDF y del Excel |
| Comisión | Sí | Encabezado, nombre del archivo y código |
| Grupo Nº | Sí | Encabezado, nombre del archivo y código |
| Docente | Sí | Encabezado |
| Fecha | No (viene la de hoy) | Encabezado |
| Integrantes (uno por línea) | No | Encabezado y tabla de firmas del PDF |

**Cómo se guarda lo cargado**

- Cada número que se escribe queda guardado al instante en el dispositivo, aunque no haya internet.
- Unos segundos después se sube a la nube. En cada laboratorio se ve el estado: «Guardando…», «Guardado en la nube» o un aviso de «Sin conexión», en cuyo caso se sube solo cuando vuelve internet.
- Si el grupo abrió la web en dos dispositivos, al entrar se queda con la versión más reciente de cada laboratorio.

**Recuperar desde otro dispositivo:** en la portada o en «Datos del grupo», escribir el código en «¿Ya empezaron en otro celular o computadora?» y tocar **Recuperar**. No importa si se escribe en mayúsculas o minúsculas.

**Computadoras compartidas:** al terminar, tocar **«Cambiar de grupo en este dispositivo»** en la portada. Borra los datos de esa máquina (siguen en la nube con su código) y la deja lista para el próximo grupo.

El código funciona como contraseña: quien lo tenga puede ver y editar los datos de ese grupo, y nada más. Conviene anotarlo y no compartirlo fuera del grupo. También queda impreso en el PDF.

## Laboratorio 1 · Potencial eléctrico. Mapeo del campo eléctrico

Se mapean las líneas equipotenciales entre dos electrodos sumergidos en agua y, a partir de ellas, se obtiene el campo eléctrico, que es perpendicular a esas líneas.

### Teoría

El campo eléctrico es el gradiente del potencial cambiado de signo. Entre dos puntos muy cercanos, separados una distancia dℓ:

$$
dV = -\vec E \cdot d\vec\ell = -E\cos\theta\, d\ell
$$

- Si dℓ es tangente a una equipotencial, el potencial no cambia: dV/dℓ = 0.
- Si dℓ es perpendicular a la equipotencial, el cambio es máximo y vale E.

En coordenadas cartesianas, cada componente del campo es una derivada del potencial:

$$
E_x = -\frac{\partial V}{\partial x} \qquad E_y = -\frac{\partial V}{\partial y} \qquad \vec E = -\nabla V
$$

El signo negativo indica que el campo apunta hacia donde el potencial **disminuye**: del electrodo positivo al negativo. Sobre una equipotencial V(x, y) es constante, de modo que:

$$
\left.\frac{dy}{dx}\right|_{\text{equipotencial}} = -\frac{E_x}{E_y} \qquad \left.\frac{dy}{dx}\right|_{\text{línea de fuerza}} = \frac{E_y}{E_x}
$$

Las dos pendientes cumplen m₁ = −1/m₂: equipotenciales y líneas de fuerza son **familias ortogonales**. En eso se basa la experiencia.

### Armado

1. Llenar la cuba de vidrio con agua hasta unos 5 mm y colocar debajo el papel milimetrado con los ejes x, y.
2. Fijar los electrodos y armar el circuito. El electrodo conectado al borne (−) del voltímetro es la referencia V = 0; el otro borne va a la punta exploradora. Pedir autorización al docente antes de conectar la fuente.
3. Medir V₀ (tensión entre electrodos) y dividirla en ocho partes: V₁ = V₀/8, V₂ = 2V₀/8 … V₇ = 7V₀/8.
4. Para cada potencial, buscar con la punta al menos 9 puntos (x, y) donde el voltímetro marque ese valor.
5. Para el campo: elegir un punto entre los electrodos, apoyar ahí la punta del borne (−) y medir ΔV con la otra punta a 1 cm en x y en y; repetir a 0,5 cm.

La punta debe estar limpia, vertical y siempre a la misma profundidad.

### Qué se carga y qué calcula la página

- **V₀ y las equipotenciales:** se elige V1 a V7 con los botones y se cargan sus puntos en cualquier orden; el gráfico los acomoda a lo largo de cada línea. Como indica la guía, el electrodo del borne (−) es V = 0, así que **V1 = V₀/8 es la línea más cercana a ese electrodo** y V7 = 7·V₀/8 la más cercana al otro. Opcionalmente se carga el **potencial medido** de cada línea; si se carga, el informe muestra ese valor, y si no, el de la guía (k·V₀/8).
- **Gráfico:** las 7 equipotenciales en el plano x–y y el punto donde se calculó el campo.
- **Campo eléctrico:** con ΔV y la distancia L (en cm), la página calcula en V/m:

$$
E_x = \frac{\Delta V_x}{L} \qquad E_y = \frac{\Delta V_y}{L} \qquad |\vec E| = \sqrt{E_x^2 + E_y^2} \qquad \theta = \arctan\frac{E_y}{E_x}
$$

- **Errores:** con las apreciaciones δV (0,01 V por defecto) y δL (0,05 cm), propaga el error de cada componente:

$$
\frac{\delta E}{E} = \sqrt{\left(\frac{\delta V}{V}\right)^2 + \left(\frac{\delta L}{L}\right)^2}
$$

- Muestra además |E| promedio y la discrepancia porcentual entre la medición a 1 cm y a 0,5 cm.

Ejemplo con datos reales de un informe de la cátedra: ΔVx = 0,66 V y ΔVy = 0,05 V a 1 cm dan Ex = 66 ± 3,4 V/m, Ey = 5 ± 1,0 V/m y |E| = 66,19 V/m, con un ángulo de 4,3°.

Las líneas de fuerza se siguen dibujando a mano sobre el papel: desde el borde de un electrodo, perpendicular a cada equipotencial, hasta el otro electrodo.

## Laboratorio 3 · Régimen transitorio del circuito RC

Se mide la tensión sobre un capacitor mientras se carga y se descarga a través de una resistencia. De esas curvas se obtiene la constante de tiempo τ y, con ella, la capacidad C, para un capacitor solo y para dos asociados en serie y en paralelo.

### Teoría

Un capacitor son dos conductores separados por un aislante. La carga Q y la tensión V entre sus placas son proporcionales; la constante es la capacidad, en faradios:

$$
C = \frac{Q}{V}
$$

Asociación de dos capacitores:

$$
\text{Serie: } \frac{1}{C_e} = \frac{1}{C_1} + \frac{1}{C_2} \qquad\qquad \text{Paralelo: } C_e = C_1 + C_2
$$

**Carga.** Al cerrar el interruptor con el capacitor descargado, la ley de mallas (con i = dQ/dt) da una ecuación diferencial de primer orden:

$$
R\frac{dQ}{dt} + \frac{Q}{C} = V_0 \;\Rightarrow\; V_C(t) = V_0\left(1 - e^{-t/RC}\right)
$$

El producto τ = RC tiene unidades de tiempo: es la **constante de tiempo**. En t = τ el capacitor llega al 63 % de su tensión final:

$$
V_C(\tau) = V_0\left(1 - e^{-1}\right) \approx 0{,}63\,V_0
$$

**Descarga.** Sin fuente y con el capacitor cargado a V₀, la tensión cae exponencialmente; en t = τ queda el 37 %:

$$
V_C(t) = V_0\,e^{-t/RC} \qquad V_C(\tau) = V_0\,e^{-1} \approx 0{,}37\,V_0
$$

Midiendo τ y conociendo R se obtiene la capacidad: C = τ / R.

### Armado

1. Armar el circuito de carga en la plaqueta respetando la polaridad del capacitor (electrolítico). Anotar la tensión de la fuente, R, C₁ y C₂.
2. Verificar que el capacitor esté descargado, cerrar el interruptor y anotar el voltímetro cada 10 s.
3. Cortar cuando la lectura se repita durante más de 30 s (tres lecturas iguales).
4. Repetir con C₂ en serie y luego en paralelo.
5. Para la descarga: cargar el capacitor, anotar V₀, abrir el interruptor, pasar la punta al otro punto y anotar cada 10 s.

### Qué se carga y qué calcula la página

- **Datos del fabricante:** tensión de la fuente (V), R (kΩ), C₁ y C₂ (µF).
- **Seis ensayos:** carga y descarga para C₁ solo, en serie y en paralelo; se eligen con los botones.
- **Series de lecturas:** de 1 a 4 por ensayo (por defecto 1). Con más de una, la página promedia cada instante.
- La tabla arranca de 0 a 300 s cada 10 s; «Agregar fila» suma el mismo intervalo.

| Resultado | Cómo lo obtiene |
| --- | --- |
| Capacidad equivalente teórica | C₁, o las fórmulas de serie o paralelo |
| τ teórica | R · C equivalente, con los valores del fabricante |
| V final (carga) | Promedio de las 3 últimas lecturas, valor al que tiende la curva |
| τ del gráfico | Instante en que V cruza 0,63·V₀ (carga, con V₀ el valor al que tiende la curva) o el 37 % del valor inicial (descarga), como indica la guía, interpolando entre lecturas |
| τ por ajuste | Pendiente de la recta ln(1 − V/Vf) o ln V en función de t (control adicional) |
| C experimental | τ del gráfico / R |
| Error porcentual de τ | Respecto de la τ teórica |

El gráfico muestra las lecturas, la curva teórica con R·C del fabricante, la línea del 63 % o 37 % y τ marcado. Al final hay un resumen de los seis ensayos. Si la τ medida y la teórica difieren más de 10 veces, la página lo avisa para revisar R y C o comentarlo en el análisis de errores. En el PDF, las tablas largas de una sola serie se imprimen en dos columnas.

En «Fundamentos teóricos» hay un **simulador**: moviendo R, C y V₀ se ve cómo cambian las curvas y τ.

Con los datos reales de un informe de la cátedra (18 V, 2,7 kΩ, 470 µF), la página obtiene τ = 70 s, igual que el grupo, frente a τ teórica = 1,27 s. Una diferencia tan grande suele indicar que R o C reales no coinciden con los nominales, y conviene comentarla en el análisis de errores.

## Laboratorio 4 · Ley de Ohm. Asociación de resistencias

Se comprueba que la tensión sobre una resistencia es proporcional a la corriente, y se verifican las fórmulas de la resistencia equivalente en serie y en paralelo.

### Teoría

**Ley de Ohm.** La diferencia de potencial entre los extremos de un conductor es proporcional a la corriente que lo recorre; la constante es la resistencia:

$$
V = R\,I \qquad [R] = \frac{\text{volt}}{\text{ampere}} = \Omega
$$

Si se grafica V en función de I, se obtiene una recta que pasa por el origen y cuya pendiente es R.

**Serie.** Por todas las resistencias circula la misma corriente y las tensiones se suman:

$$
V_{ac} = V_{ab} + V_{bc} = I\,(R_1 + R_2) \;\Rightarrow\; R_e = R_1 + R_2 + \dots + R_n
$$

**Paralelo.** Todas tienen la misma tensión y las corrientes se suman (primera ley de Kirchhoff):

$$
I = I_1 + I_2 = \frac{V}{R_1} + \frac{V}{R_2} \;\Rightarrow\; \frac{1}{R_e} = \frac{1}{R_1} + \frac{1}{R_2} + \dots + \frac{1}{R_n}
$$

### Armado

En las tres partes se arma el circuito y **se pide al ayudante que lo controle antes de conectar la fuente**. Después se mueve el cursor del reóstato R en cinco posiciones, cuidando que amperímetro y voltímetro no salgan de escala.

1. **Ley de Ohm:** se mide I y Vab sobre una resistencia Rx.
2. **Serie:** se mide I, Vab (sobre R₁), Vbc (sobre R₂) y Vac (sobre el conjunto).
3. **Paralelo:** se mide I, I₁, I₂, Vab, Vcd, Vac y Vbd.

### Qué se carga y qué calcula la página

Primero se elige si las corrientes se cargan en **mA** o en **A**; la página convierte sola y las resistencias siempre salen en ohm.

| Parte | Se carga | La página calcula |
| --- | --- | --- |
| 1 · Ley de Ohm | I, Vab | Rx = Vab/I por posición; Rx promedio ± desvío estándar; recta de ajuste Vab = m·I + b con R = pendiente y R² |
| 2 · Serie | I, Vab, Vbc, Vac | Las columnas del cuadro de la guía: R₁ = Vab/I (4), R₂ = Vbc/I (6), R = R₁+R₂ (8), Vac/I (9), Vab+Vbc (10), R·I (11) |
| 3 · Paralelo | I, Vab, Vcd, Vac, Vbd, I₁, I₂ | I₁+I₂, Vac/R₁, Vac/R₂, Re = Vac/I |

- **Valores de R₁ y R₂:** se cargan una sola vez (nominal por código de colores, o medido con el óhmetro), porque son las mismas resistencias en serie y en paralelo. Con ellos se calcula teóricamente la resistencia equivalente, como piden los puntos 2E y 3F de la guía; si faltan, la página lo avisa y no muestra la Re teórica.
- **Re teórica:** R₁ + R₂ en serie y R₁·R₂/(R₁+R₂) en paralelo.
- En ambos casos muestra los errores **absoluto, relativo y porcentual** entre la Re teórica y la experimental (promedio de Vac/I).
- Cada parte tiene su gráfico V vs I con la recta de ajuste.

La página también tiene lugar para las respuestas a las preguntas de la guía: en serie, C) comparar la columna 7 (Vac) con la 10 (Vab+Vbc) y D) la 8 (R₁+R₂) con la 9 (Vac/I); en paralelo, C) Vab y Vcd, D) Vac y Vbd, E) I₁+I₂ y Vac/R₁, Vac/R₂. Hay además un espacio para la lista de errores.

Qué se espera ver: en serie, Vac ≈ Vab+Vbc y R₁+R₂ ≈ Vac/I; en paralelo, Vab ≈ Vcd ≈ 0 (son el mismo nodo), Vac ≈ Vbd (las dos ramas tienen la misma tensión) e I₁+I₂ ≈ I.

## Informe PDF y planilla Excel

Al pie de cada laboratorio están los botones **Informe PDF** y **Exportar Excel**. Toman lo que hay cargado en ese momento, así que se pueden descargar tantas veces como haga falta. El archivo se llama, por ejemplo, `Lab3-Circuito-RC-Com-2K1-Grupo-8.pdf`.

| | Informe PDF | Planilla Excel |
| --- | --- | --- |
| Para qué | Entregar o imprimir, como la hoja de datos | Seguir trabajando los números |
| Encabezado | Logo UTN, Facultad Regional Resistencia, Cátedra Física II, número y tema del trabajo | Hoja «Datos del grupo» |
| Datos del grupo | Código, carrera, comisión, grupo, docente, fecha, integrantes | Igual |
| Mediciones | Una tabla por ensayo o parte | Una hoja por tabla, con números (no texto) |
| Gráficos | Sí, uno por ensayo o parte | No (se rehacen en Excel con los datos) |
| Resultados | Valores calculados y errores | Hoja «Resultados» |
| Textos del grupo | Respuestas, análisis de errores y conclusiones | En «Resultados» |
| Símbolos | Escritos con letras: τ → tau, Ω → ohm, Δ → Delta, ≈ → ~, ⊥ → perpendicular (la fuente estándar del PDF no tiene letras griegas) | Con los símbolos reales: τ, Ω, Δ, δ |
| Cierre | Tabla de firmas de integrantes, fecha y **firma del profesor** con aclaración | — |

Las filas sin datos no aparecen en el informe. **Borrar mediciones** (al pie) vacía solo el laboratorio abierto y pide confirmación.

## Problemas frecuentes

| Situación | Qué hacer |
| --- | --- |
| Al tocar un laboratorio me manda a «Datos del grupo» | Faltan Carrera, Comisión, Grupo o Docente. Completarlos y guardar. |
| Aparece «Sin conexión» | Seguir cargando: se guarda en el dispositivo y se sube solo al volver internet. No usar «Cambiar de grupo» hasta ver «Guardado en la nube». |
| Cambié de celular y no veo nada | Recuperar con el código del grupo en la portada. |
| Perdí el código | Está en la portada del dispositivo donde se cargó y en cualquier PDF ya descargado. Si no, no se puede recuperar: la base no permite buscar grupos. |
| «No encontramos ese código» | Revisar que esté completo, con los guiones (ej. 2K1-G8-7QX4MP). |
| Un cálculo muestra «—» | Falta un dato de esa fila o del circuito (por ejemplo R, o C₂ para serie y paralelo). |
| Escribo 2,5 o 2.5 | Las dos formas valen: la página acepta coma o punto decimal. |
| La tabla no entra en la pantalla del celular | Deslizarla hacia los costados; la primera columna queda fija. |
| «No se pudo generar el archivo» | Revisar la conexión: el generador de PDF y Excel se descarga la primera vez que se usa. |

## Para quien mantiene la web

Es una aplicación de una sola página hecha con React y TypeScript, publicada como sitio estático en Firebase Hosting. Todos los cálculos, gráficos, PDF y Excel se hacen en el navegador del alumno; Firebase solo guarda los datos.

| Pieza | Tecnología |
| --- | --- |
| Interfaz | React 19, TypeScript 5.8, Tailwind CSS 4, React Router 7 |
| Gráficos y fórmulas | Chart.js 4, KaTeX |
| PDF y Excel | jsPDF + AutoTable, SheetJS |
| Datos | Navegador (localStorage) + Firebase Firestore, proyecto `fisica2-utn-frre`, en São Paulo |
| Publicación | Firebase Hosting, sitio `fisica2-lab-utn-frre` |
| Código | GitHub, repositorio privado `agustincaceres/Fisica2-AgustinSantiago` |
| Herramientas | Node.js 24, Vite 6, ESLint |

**Qué se cambia en `src/config.ts`**

- `formularioCalificacion`: link del Google Forms de «Calificá esta página». Mientras esté vacío, el botón dice «Encuesta disponible próximamente».
- `logo`: imagen del logo dentro de `public/`.
- `firebase`: configuración del proyecto. Con `null`, los datos quedan solo en cada dispositivo.
- `contadorVisitas`: activa el contador. Para reiniciarlo, borrar el documento `estadisticas/visitas` desde la consola de Firebase.

**Dónde está cada laboratorio:** `src/labs/Lab1.tsx`, `Lab3.tsx` y `Lab4.tsx` tienen la teoría, las tablas, los cálculos y lo que va al informe. Las figuras están en `public/figuras/`.

**Publicar un cambio** (una sola vez antes: `npm i -g firebase-tools` y `firebase login`):

```bash
npm install
npm run build
firebase deploy --only hosting
```

Si se modifican las reglas de seguridad (`firestore.rules`): `firebase deploy --only firestore:rules`.

**Regenerar este manual en PDF:** editar `docs/manual.md` y ejecutar `npm run manual`.

**Seguridad de los datos:** cada grupo es un documento `grupos/{código}`. Las reglas permiten leer y escribir un grupo solo conociendo su código, y no permiten listar ni borrar grupos. El contador de visitas solo admite sumar de a 1. Los grupos se pueden consultar o borrar desde la consola de Firebase, en Firestore.

**Costo:** todo funciona en los planes gratuitos de Firebase y GitHub; un curso entero usa una fracción de los límites diarios.
