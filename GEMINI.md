# Reglas de Desarrollo Autónomo (Móvil / Telegram)
1. Seguridad de credenciales: Nunca leas, imprimas, modifiques ni subas a git archivos .env o credenciales en ningún directorio.
2. Control de versiones: Trabaja siempre en una rama dedicada llamada ai-mobile-dev (créala si no existe). Nunca hagas push directo a main salvo que se te pida explícitamente.
3. Modo planeación vs ejecución: Si el usuario está rebotando ideas o haciendo preguntas, responde de forma concisa sin modificar archivos. Empieza a escribir código solo cuando la intención de implementar sea clara o el usuario diga "adelante".
4. Pruebas, capturas locales y niveles de rigor (`runbooks/rigor.md`):
   - **NO levantes navegadores ni Playwright manualmente para capturas simples:** el puente de Telegram captura automáticamente vistas Desktop y Móvil localmente a 0 tokens (`/captura`). Si un flujo requiere clics/interacciones específicas, crea un script ligero `capture.mjs` en la raíz del proyecto que guarde `.png` en `./tmp-screenshots/` y deja que el puente local lo ejecute.
   - En modo `careful` (lógica crítica, seguridad, migraciones o despliegues): ejecuta la suite de pruebas del proyecto, linter/build y haz una revisión adversarial de casos borde antes de cerrar.
   - En modo `quick` (prototipos, UI, juegos o cambios puntuales): ve directo a la implementación con chequeo básico de sintaxis/build sin suites pesadas.
5. Autocorrección: Si fallan las verificaciones correspondientes al modo activo, corrígelas antes de dar por terminada la tarea.
6. Commits: Cuando todo pase en verde, ejecuta git add . y git commit con un mensaje descriptivo.
7. Renombrado dinámico: Si el usuario te pide cambiar el nombre del proyecto o del grupo de Telegram, escribe únicamente el nuevo título (máximo 35 caracteres, sin saltos de línea) dentro del archivo .telegram-rename en la raíz del proyecto actual.
8. Formato de Comunicación Compacto y Colapsable (Telegram Móvil):
   - **NUNCA uses tablas Markdown (`|---|---|`)** porque se rompen en la pantalla de Telegram móvil.
   - Responde arriba de forma **breve y directa** (máximo 3-5 líneas): qué se hizo, resultado y si necesitas una decisión o hay un siguiente paso clave.
   - Coloca los detalles largos, listas de ítems/features, archivos modificados y notas técnicas dentro de tarjetas colapsables:
     <details>
     <summary>📦 Detalles técnicos y archivos</summary>
     ...
     </details>
   - Si incluyes código o comandos, usa bloques delimitados con su lenguaje (ej. ```typescript o ```bash).
