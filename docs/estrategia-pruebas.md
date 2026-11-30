# Informe de estrategia de pruebas

**Grupo**: Rubiel Rodríguez, Juan Carlos Sánchez, Juan Manuel Arcila · **Ficha**: 3228970 · **Stack**: React + Express + MySQL · **Fecha**: 2026-11-29

---

## 1. Qué hace la app y qué no puede fallar

El SGP gestiona los proyectos formativos del SENA: el instructor crea el proyecto y su equipo, asigna tareas y califica las entregas de los aprendices.

| Riesgo | Por qué importa |
|---|---|
| Un rol hace lo que no le corresponde | Expone datos de otros equipos (un aprendiz no puede liderar un proyecto ni ver proyectos ajenos) |
| El instructor no puede crear el proyecto | Sin proyecto no hay equipo, tareas ni entregas |
| El aprendiz no queda en el equipo, o queda repetido | No ve sus tareas; la BD aún acepta el duplicado (incidencia #46) |
| Se pierde una entrega o su comentario | Es la evidencia que se califica |
| Un dato mal formado tumba el API (500) | El usuario no sabe qué corregir; las pruebas encontraron 5 casos y se corrigieron |

---

## 2. Qué prueba cada capa y por qué

| Capa | Qué verifica | Herramienta | Tests |
|---|---|---|---|
| Unitarias y componentes (frontend) | Pantallas por rol, validaciones, filtros y errores del API en pantalla | Vitest + Testing Library + MSW | 363 |
| Unitarias y API (backend) | Controladores, validadores, permisos por rol y rutas | Vitest + supertest, stubs de `db.query` | 370 |
| Integración con BD | Restricciones reales (NOT NULL, FK, fechas, UNIQUE) y consultas | Vitest + MySQL 8.0.42 | 21 + 1 fallo esperado |
| E2E (flujos críticos) | Login, crear proyecto, entregar tarea, agregar al equipo, doble clic y red lenta | Playwright | 19 |

**Por qué esta forma:** la lógica del SGP vive en el backend (validaciones, permisos y reglas de negocio), por eso es la capa con más tests y más hallazgos. El frontend cambia mucho por rol, y eso se prueba rápido con componentes. Las restricciones de la tabla solo las ve un MySQL real, y ahí aparecieron los 500 de la S6. Los E2E son pocos porque son lentos: cubren solo los flujos que no pueden fallar.

---

## 3. Qué no se prueba y por qué

| Fuera de la suite o de la cobertura | Motivo |
|---|---|
| `backend/src/config/db.js` | Solo crea el pool; lo ejercitan los tests de integración |
| `frontend/src/main.jsx` | Solo monta la app; si falla, lo detectan los E2E |
| `utils/index.js`, `ResetPasswordPage.jsx` | Reexportan o envuelven código que ya tiene test |
| Integración y E2E en el porcentaje | Corren aparte; el umbral se mide con las unitarias |
| Correo real (SMTP), carga y rendimiento | Fuera del alcance: en pruebas `MAIL_MODE=console` |

---

## 4. Datos y entornos

- **BD de pruebas:** MySQL 8.0.42 (la versión de producción) en el puerto 3307, con nombre `_test`: en local con `docker-compose.test.yml` y en el CI como servicio.
- **Limpieza:** antes de cada test, `limpiarBd()` hace `TRUNCATE` de todas las tablas y se niega a correr si la BD no termina en `_test`.
- **Dobles:** `db.query` con stubs (backend), MSW y mocks de servicios (frontend), WebSocket falso, correo en consola y red lenta con `page.route`. Reales: MySQL en integración y E2E, y el navegador en E2E.
- **Datos de los E2E:** cada test crea sus usuarios y proyectos por el API con nombres únicos; la sesión del administrador se prepara una vez en `global-setup.js`.

---

## 5. CI y umbrales

El pipeline de integración continua está definido en [`.github/workflows/tests.yml`](../.github/workflows/tests.yml). Corre en cada pull request y push a ramas protegidas:
- `frontend`: corre 363 tests unitarios y sube `coverage-frontend` como artefacto.
- `backend`: corre 370 tests unitarios y sube `coverage-backend` como artefacto.
- `integration`: levanta servicio `mysql:8.0.42` con healthcheck, carga el esquema y corre los tests con cero saltados.
- `e2e`: levanta backend en segundo plano, espera respuesta con `curl --retry 30` y ejecuta los 19 flujos; sube `e2e-report` ante fallos.
- `evidencia-individual`: audita commits de prueba por autor en la semana.
- **Checks obligatorios** en el ruleset de `main`: `frontend`, `backend`, `integration`, `e2e`.
- **Dos runs seguidos en verde en `main`**, sin reintentos de fallos: [run 1](https://github.com/juancsan10/SGP/actions/runs/46486232565/attempts/1) · [run 2](https://github.com/juancsan10/SGP/actions/runs/46486232565/attempts/2).

| Capa | Cobertura actual | Umbral configurado |
|---|---|---|
| **Frontend** | 82.43 % (líneas) | 82 % |
| **Backend** | 83.27 % (líneas) | 83 % |

---

## 6. Hallazgos y riesgos conocidos

| Defecto encontrado por las pruebas | Capa detectora | Estado |
|---|---|---|
| Crear proyecto con instructor inexistente respondía 500 | API (S6) | Corregido (404 Not Found) |
| Asignar aprendiz como responsable del proyecto respondía 201 | API (S6) | Corregido (400 Bad Request) |
| Fecha imposible (`2026-02-30`) respondía 500 | API (S6) | Corregido (400 Bad Request) |
| Borrado de fase/entregable con registros hijos respondía 500 | API (S6) | Corregido (409 Conflict) |
| Fecha de entrega válida rechazada después de 7 p. m. (UTC-5) | API (S6) | Corregido (cálculo de fechas en zona local) |
| Mensajes de error en MSW desalineados con el backend real | Front (S6) | Corregido con tests de respuestas reales |
| `try/catch` vacío en tests de subida enmascaraba errores | Front (S6) | Corregido (PR #35) |
| Pérdida de comentarios del aprendiz por recarga lenta en UI | E2E (S7) | Corregido en `ProyectoDetallePage.jsx` |
| Fallo en alerta de reunión rompía la creación (500) | API (S7) | Corregido (201 Created resiliente) |
| Rate limit de login compartido entre tests causaba 429 flaky | E2E (S7) | Corregido (`LOGIN_RATE_LIMIT_MAX=1000`) |
| Ausencia de `DATABASE_URL` saltaba tests de integración en silencio | BD (S8) | Corregido (falla explícitamente en CI) |
| `equipos_proyecto` acepta aprendices duplicados (falta UNIQUE) | BD (S6) | **Incidencia #46** (test `it.fails`) |

---

## 7. Evidencia individual y lecciones aprendidas

### Participación por autor (`git shortlog -sn --since="2026-09-01" HEAD -- '*tests/*'`)

| Integrante | Capas trabajadas en la rotación | Commits de prueba |
|---|---|---|
| **Rubiel Rodríguez** | E2E (S1, S4, S7), API (S2, S6), Front (S3, S5), BD (S8) | 35 |
| **Juan Manuel Arcila** | E2E (S1, S5, S7, S8), Front (S2, S3, S6), API (S4) | 26 |
| **Juan Carlos Sánchez** | E2E (S1, S2, S7), Front (S3, S4, S8), API (S5), BD (S6) | 25 |

### Lecciones aprendidas
1. **El CI que no falla miente**: si los tests de integración se saltan sin base de datos o si un `try/catch` oculta aserciones, el pipeline da falsa seguridad.
2. **Selectores accesibles**: apoyarse en roles, etiquetas y texto visible (`getByRole`, `getByLabel`) hace que los tests E2E y de componentes sobrevivan a refactorizaciones visuales.
3. **Aislamiento real**: levantar servicios de base de datos idénticos a producción y truncar datos entre pruebas elimina completamente la fragilidad y el estado compartido.
