# Rasante Rally

Prueba web de escritorio para Discord. Se juega en [Brasil](https://rasante-rally.jataiapp.com.br/) o en [Virginia](https://rasante-rally.onrender.com/). Para compartir una sala usen el mismo servidor. La actividad se instala desde https://discord.com/oauth2/authorize?client_id=1584418325033783369

- Individual guarda un récord por tramo en el navegador. Se maneja con WASD o flechas, espacio acciona el freno de mano y R devuelve el auto al trazado. La caja automática viene activa. Seleccioná Manual antes de entrar para usar Q y E.
- Contrarreloj usa fantasmas sin contacto. Carrera en grupo usa una grilla de dos columnas y colisiones. Corré una vuelta de hasta cuatro minutos. Cuando llega el primero se conceden hasta 45 segundos al resto.
- El líder elige modo, circuito y largada. Para jugar en la web, entrá y copiá el enlace de sala. En Discord todos deben entrar a la misma actividad y tocar Entrar a la sala. La partida admite de dos a seis personas. Si la carrera ya empezó hay que esperar a la sala siguiente.

## Cámara y autos 3D

Todas las carreras usan autos y escenarios 3D low poly. Cada auto lleva su número en el techo y las puertas. En multijugador, una flecha verde identifica tu auto. La maqueta del menú tiene una cámara independiente.

El zoom sigue la velocidad. El cliente compensa el tamaño de los autos y las sombras en pantalla. Las colisiones usan las dimensiones físicas. El cliente mide el tiempo de ida y vuelta de los mensajes de la sala y estima el movimiento de los rivales hasta 170 ms entre actualizaciones. El servidor resuelve los contactos y los resultados.

## Desarrollo

Node 22 o superior. Ejecutá `npm ci`, `npm run build` y `npm start`. Abrí http://localhost:4336. Las pruebas locales se ejecutan con `npm test` y arrancan su propia instancia en 4348. Para una prueba en un servicio de prueba aislado usá `LIVE=https://dominio npm test`.

La aplicación corre en el navegador. Unity 6000.7.1f1 con URP y Pipeline 1.2.0 dibuja mallas generadas por web/scene.js. Rasante/Assets/RallyView.cs y Plugins/Rasante.jslib enlazan el motor y las coordenadas con la página. La interfaz, el audio y el SDK de Discord viven en el cliente web. El navegador y el servidor Node comparten la física de web/physics.js. El proceso Node simula a 60 Hz y envía estados a 20 Hz por WebSocket /race. El editor por sí solo no ejecuta la interfaz ni la simulación web.

El repo ya incluye la compilación WebGL en public/Build. Para reconstruir después de editar C# o el shader, cerrá el editor del proyecto, entrá en la subcarpeta Rasante y ejecutá `unity run . -- -buildTarget WebGL -executeMethod RallyBuild.Web -nographics`. Copiá los cuatro archivos de dist/Rally/Build a public/Build en la raíz. El servidor entrega .gz con Content-Encoding gzip y application/wasm para el motor.

El servicio gratuito usa un único proceso y salas efímeras. Se pierden las carreras activas si el servicio se reinicia. Los nombres son alias locales, sin verificación de identidad ni clasificación global. En Discord, la clave compartida sale de instance_id. El cliente web usa un enlace con un identificador aleatorio que funciona como invitación. Compartilo solo con tus invitados.

El plan de Render es gratuito. No se enlazó Unity Cloud. La plantilla local 3D URP se extrajo del editor y se registró con la CLI. Se aplicó una cámara ortográfica propia con seguimiento suavizado, mallas de colores por vértice e iluminación simulada por caras para mantener la estética low poly.

## Referencias de implementación

Se consultaron las guías incluidas con Unity de creación de proyecto, CLI (common-workflows, integration-advanced, build-run-test, projects-templates), paquetes, Pipeline, multijugador, optimización web y craft-game-floors. El manual local del editor incluye webgl-interactingwithbrowserscripting, webgl-building y webgl-building-distribution. Se usaron las guías de Discord de creación de actividades y networking. La fuente Barlow se distribuye con su licencia en public.
