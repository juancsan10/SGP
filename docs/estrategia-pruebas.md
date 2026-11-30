# Informe de estrategia de pruebas

**Grupo**: Rubiel Rodríguez, Juan Carlos Sánchez, Juan Manuel Arcila · **Ficha**: 3228970 · **Stack**: React + Express + MySQL · **Fecha**: 2026-11-29

---

## 1. Qué no puede fallar (flujos críticos)

El Sistema de Gestión de Proyectos (SGP) SENA tiene cuatro flujos fundamentales cuyo fallo detendría la operación pedagógica:
1. **Autenticación y autorización por rol**: control estricto entre Administrador, Instructor y Aprendiz; protección contra contraseñas erróneas, tokens JWT inválidos o expirados y rate limit en intentos fallidos.
2. **Creación y asignación de proyectos por el instructor**: registro con nombre y fechas válidas, validación de instructores existentes y prohibición de aprendices como líderes de proyecto.
3. **Asignación de aprendices al equipo**: vinculación sin duplicados que permite a los aprendices acceder inmediatamente a las tareas y tableros del proyecto.
4. **Entrega de tareas y retroalimentación**: subida segura de archivos, validación de tipos permitidos, calificación y avisos en tiempo real sin pérdida de comentarios.

---

## 2. Qué prueba cada capa (responsabilidades)

Seguimos una pirámide de pruebas automatizadas con responsabilidades no superpuestas:
- **Unitarias Frontend (363 tests · Vitest + RTL + MSW)**: validan renderizado condicional, manejo accesible de modales y diálogos, filtros y paginación, y simulación de respuestas de red (200, 400, 401, 404, 409).
- **Unitarias Backend (370 tests · Vitest)**: validan lógica de controladores, servicios de correo/alertas, reglas de validación en `express-validator` y manejo de ramas sin base de datos real mediante mocks controlados.
- **Integración (21 tests + 1 fallo esperado · Vitest + MySQL 8.0.42)**: ejecutan consultas SQL reales sobre el puerto 3307, verificando constraints de integridad referencial, transacciones, filtros por fecha y ordenamiento.
- **End-to-End (19 tests · Playwright)**: ejecutan los flujos completos en navegador Chromium levantando el backend en segundo plano y el frontend con Vite, validando la interacción de punta a punta.

---

## 3. Qué no se prueba y por qué (criterios de exclusión)

Para maximizar el retorno de inversión y evitar mantenimiento redundante, se excluyen deliberadamente:
- `frontend/src/utils/index.js`: reexporta funciones de ayuda que ya cuentan con pruebas unitarias específicas en sus respectivos módulos.
- `ResetPasswordPage.jsx`: componente envoltorio delgado de `PasswordRecovery.jsx`; la lógica de validación del código y actualización ya está probada al 100 %.
- Métodos de logging a consola y dependencias externas de librerías empaquetadas sin modificaciones internas.

---

## 4. Datos y entornos (aislamiento, limpieza y configuración)

- **Base de datos de pruebas**: MySQL 8.0.42 aislado en puerto 3307 (`SistemaGestionProyectosSENA_test`), idéntico al motor de producción definido en `docker-compose.yml`.
- **Limpieza de estado**: en cada archivo de integración, `limpiarBd()` ejecuta `TRUNCATE` de todas las tablas con `FOREIGN_KEY_CHECKS=0` e inserta los tres roles básicos. La función valida que el nombre de la BD termine en `_test` antes de actuar.
- **Aislamiento en E2E**: cada prueba crea sus propios usuarios y proyectos con identificadores únicos (`unico('Proyecto equipo')`), impidiendo que un test altere el estado de otro.

---

## 5. CI y umbrales

El pipeline de integración continua está definido en [`.github/workflows/tests.yml`](../.github/workflows/tests.yml). Corre en cada pull request y push a ramas protegidas:
- `frontend`: corre 363 tests unitarios y sube `coverage-frontend` como artefacto.
- `backend`: corre 370 tests unitarios y sube `coverage-backend` como artefacto.
- `integration`: levanta servicio `mysql:8.0.42` con healthcheck, carga el esquema y corre los tests con cero saltados.
- `e2e`: levanta backend en segundo plano, espera respuesta con `curl --retry 30` y ejecuta los 19 flujos; sube `e2e-report` ante fallos.
- `evidencia-individual`: audita commits de prueba por autor en la semana.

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
| **Rubiel Rodríguez** | E2E (S1, S4), API (S2, S6), Front (S3, S5), BD (S8) | 35 |
| **Juan Manuel Arcila** | E2E (S1, S5, S7, S8), Front (S2, S3, S6), API (S4) | 26 |
| **Juan Carlos Sánchez** | E2E (S1, S2, S7), Front (S3, S4, S8), API (S5), BD (S6) | 25 |

### Lecciones aprendidas
1. **El CI que no falla miente**: si los tests de integración se saltan sin base de datos o si un `try/catch` oculta aserciones, el pipeline da falsa seguridad.
2. **Selectores accesibles**: apoyarse en roles, etiquetas y texto visible (`getByRole`, `getByLabel`) hace que los tests E2E y de componentes sobrevivan a refactorizaciones visuales.
3. **Aislamiento real**: levantar servicios de base de datos idénticos a producción y truncar datos entre pruebas elimina completamente la fragilidad y el estado compartido.
