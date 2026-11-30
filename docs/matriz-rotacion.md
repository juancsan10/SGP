# Matriz de rotación de capas

**Grupo**: SGP SENA — Sistema de Gestión de Proyectos · **Ficha**: 3228970 · **Stack**: React + Express + MySQL

Capas: **Front** (React) · **API** (backend) · **BD** (integración) · **E2E** (Playwright)

Reglas:

- Cada semana cambias de capa. No repites capa hasta haber pasado por las cuatro.
- En la columna escribe la capa y, al cerrar la semana, el enlace a tu PR de tests.
- Quien revisa tu PR debe haber trabajado en otra capa esa semana.
- Cada integrante llena solo su fila.

| Integrante (usuario GitHub) | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 |
|---|---|---|---|---|---|---|---|---|---|
| Rubiel Rodríguez (@Rubloxil) | E2E: login exitoso | API: permisos por rol y reglas de proyectos | Front: EliminarUsuarioModal | E2E: seguridad y errores del API | Front: cliente HTTP con MSW y recuperación de contraseña | API: proyectos, equipos, fases y entregables contra la BD ([PR #28](https://github.com/juancsan10/SGP/pull/28)) | E2E: instructor crea un proyecto ([PR #29](https://github.com/juancsan10/SGP/pull/29)) | BD: job de integración con MySQL como servicio y backend al 80 % ([PR #39](https://github.com/juancsan10/SGP/pull/39)) | Todas |
| Juan Manuel Arcila (@JuanArcila1) | E2E: campos vacíos | Front: validaciones, filtros y paginación | Front: EntregasPage | API: proyectos | E2E: estados con page.route | Front: handlers de MSW contra el backend real ([PR #28](https://github.com/juancsan10/SGP/pull/28)) | E2E: instructor agrega un aprendiz al equipo ([PR #29](https://github.com/juancsan10/SGP/pull/29)) | E2E: job e2e en el CI con backend en segundo plano y reporte de Playwright ([PR #39](https://github.com/juancsan10/SGP/pull/39)) | Todas |
| Juan Carlos Sánchez (@juancsan10) | E2E: contraseña incorrecta | E2E: CI + rutas protegidas y páginas | Front: SolicitudesPanel | Front: contrato del API | API: correo, tiempo real y avisos que fallan | BD: BD de pruebas y restricciones de proyectos ([PR #28](https://github.com/juancsan10/SGP/pull/28)) | E2E: aprendiz entrega una tarea ([PR #29](https://github.com/juancsan10/SGP/pull/29)) | Front: job frontend con cobertura como artefacto y frontend al 80 % ([PR #39](https://github.com/juancsan10/SGP/pull/39)) | Todas |

Grupo de 3: rotamos entre Front, API y E2E (la capa BD se cubre desde la semana 6).

## Regla de rama

Ruleset `test y main protegidas` activo desde la semana 2 sobre `main`, `develop` y `test`: PR obligatorio con 1 aprobación y checks `frontend` y `backend` en verde.

## Cobertura semanal

Anota la cobertura real al cerrar cada semana. El umbral de la semana siguiente es el mayor entre el piso del plan y este valor, redondeado hacia abajo.

| Semana | Frontend (%) | Backend (%) | Umbral configurado para la semana siguiente |
|---|---|---|---|
| S1 (línea base) | 0 | 0 | 0 en la config (línea base) |
| S2 | 35.63 | 34.3 | Frontend 35 · Backend 34 (líneas) |
| S3 | 46.75 | 43.01 | Frontend 46 · Backend 43 (líneas) |
| S4 | 55.43 | 53.1 | Frontend 55 · Backend 53 (líneas) |
| S5 | 65.03 | 60.13 | Frontend 65 · Backend 60 (líneas) |
| S6 | 71.17 | 70.45 | Frontend 71 · Backend 70 (líneas; piso 70) |
| S7 | 75.55 | 75.6 | Frontend 75 · Backend 75 (líneas; piso 75) |
| S8 | 82.43 | 83.27 | Frontend 82 · Backend 83 (líneas; piso 80) |

> La línea base es 0% porque el proyecto no tenía pruebas unitarias y los E2E no cuentan para la cobertura. Se mide con `pnpm test` en `frontend/` y en `backend/`.

## Registro de vocero aleatorio

El vocero escribe su respuesta **antes** de que el instructor llegue a la mesa; el instructor la verifica con una pregunta corta y anota el resultado.

| Semana | Vocero | Capa preguntada | Respuesta escrita | Resultado (Alto / Medio / Bajo) |
|---|---|---|---|---|
| S1 | | | | |
