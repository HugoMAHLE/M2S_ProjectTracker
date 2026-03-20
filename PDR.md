# PRD — ProjectFlow (Gestor de Proyectos Empresarial)
**Versión:** 1.1  
**Fecha:** Marzo 2026  
**Estado:** Borrador  
**Autor:** Equipo de Producto

---

## 1. Resumen Ejecutivo

ProjectFlow es un gestor de proyectos empresarial SaaS orientado a equipos internos. Permite organizar el trabajo en una jerarquía clara de **Proyectos → Fases → Tareas → Actividades**, con visibilidad compartida entre miembros del equipo a través de tableros Kanban personalizados, diagramas de Gantt por proyecto y líneas de tiempo de avance. El sistema está diseñado para ofrecer trazabilidad de tiempos estimados vs. reales, asignación multi-miembro, y seguimiento granular del estado de cada unidad de trabajo.

---

## 2. Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Backend | Node.js (Express o Fastify) |
| Frontend | React + TypeScript |
| Estilos | CSS (con variables CSS / design tokens custom) |
| Base de Datos | PostgreSQL (relacional, ideal para jerarquías y relaciones muchos-a-muchos) |
| Autenticación | JWT + Refresh Tokens (sesiones persistentes) |
| Hashing | bcrypt (passwords) |
| WebSockets | Socket.io (actualizaciones en tiempo real en Kanban y comentarios) |
| Email | Nodemailer + SMTP (servidor local o relay empresarial) |
| Job Scheduler | pg-boss (cola de jobs sobre PostgreSQL, sin Redis) |
| Hosting | Servidor local (self-hosted) |
| API | REST + WebSocket |

---

## 3. Objetivos del Producto

- Centralizar la gestión de proyectos del equipo en una sola herramienta interna.
- Dar visibilidad del progreso real vs. estimado a nivel de actividad, tarea y fase en porcentajes.
- Permitir colaboración multi-miembro con vista Kanban personalizada por usuario.
- Facilitar la planificación temporal con Gantt interactivos.
- Mantener un historial de comentarios y cambios por elemento de trabajo.
- Controlar el acceso y permisos mediante un sistema de roles jerárquico empresarial.
- Mantener al equipo informado mediante notificaciones internas y por correo electrónico.
- Enviar recordatorios automáticos ante actividades próximas a vencer o vencidas.

---

## 4. Sistema de Usuarios, Autenticación y Roles

### 4.1 Autenticación

El sistema utiliza autenticación propia (no OAuth de terceros), pensada para un entorno empresarial interno self-hosted.

**Flujo de login:**
1. El usuario ingresa correo y contraseña en la pantalla de login.
2. El backend valida credenciales. Las contraseñas se almacenan como hash con **bcrypt**.
3. Si es válido, se emiten dos tokens: un **Access Token** (JWT, vida corta: 15–60 min) y un **Refresh Token** (vida larga: 7–30 días, almacenado en DB).
4. El Refresh Token permite renovar el Access Token sin pedir credenciales nuevamente.
5. Al cerrar sesión, el Refresh Token se invalida en base de datos.

**Consideraciones de seguridad:**
- Límite de intentos fallidos (rate limiting en endpoint de login).
- Los tokens JWT llevan el `user_id` y el `role` embebidos para no hacer query extra por request.
- Refresh Tokens rotativos: cada renovación emite uno nuevo e invalida el anterior.
- Soporte para "Cerrar todas las sesiones" (invalida todos los refresh tokens del usuario).

**Campos del modelo `User`:**

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `nombre` | string | Nombre completo |
| `email` | string | Único, usado como username |
| `password_hash` | string | bcrypt hash |
| `role` | enum | Ver jerarquía de roles |
| `departamento` | string | Área o departamento del usuario |
| `avatar_url` | string | Foto de perfil (opcional) |
| `activo` | boolean | Para desactivar sin borrar |
| `ultimo_acceso` | timestamp | |
| `creado_en` | timestamp | |
| `notif_email` | boolean | Si acepta notificaciones por correo |
| `notif_interna` | boolean | Si acepta notificaciones in-app |

> **Sugerencia:** Agregar un campo `timezone` por usuario para que los recordatorios se envíen en la hora local correcta de cada miembro.

---

### 4.2 Jerarquía de Roles (Dinámica)

Los roles ahora tienen un **nivel jerárquico configurable** almacenado en la base de datos. El nivel determina la posición en la jerarquía (1 = máximo poder). Los roles pueden ser creados, editados o eliminados dinámicamente (excepto los roles de sistema).

> **Nota:** La tabla de roles fue definida en la sección 4.5. El campo `level` en la tabla `roles` define la jerarquía. Un rol con nivel menor tiene más autoridad que uno con nivel mayor.

#### Tabla `roles` (resumen)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `level` | int | Nivel jerárquico (1 = máximo poder) |
| `name` | string | Nombre técnico del rol |
| `display_name` | string | Nombre para mostrar |

> Los roles por defecto (Admin, Gerente, Coordinador, etc.) tienen niveles predefinidos pero pueden ser modificados por un Administrador.

#### Comparación de niveles por defecto (Ejemplo, los nombres del rol podrian variar)

```
Nivel 1 — ADMIN        (level: 1)
Nivel 2 — GERENTE     (level: 2)
Nivel 3 — COORDINADOR (level: 3)
Nivel 4 — INGENIERO   (level: 4)
Nivel 4 — ASISTENTE   (level: 4)  ← mismo nivel
Nivel 4 — TECNICO     (level: 4)
Nivel 5 — OBSERVER    (level: 5)
```

> **Nota:** En el nuevo sistema dinámico, puedes crear nuevos roles con cualquier nivel. Por ejemplo, podrías crear un rol "Supervisor" con nivel 3.5 entre Coordinador e Ingeniero.

---

### 4.3 Estructura Organizacional por Áreas (Dinámica)

Las **Áreas** son la unidad organizacional central que conecta roles, jerarquías y proyectos. Ahora las reglas de pertenencia y reporte son **dinámicas** y se configuran en la base de datos, no en código.

#### Tabla `areas`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `nombre` | string | Nombre del área (Ingeniería, Ensamble, Producción, etc.) |
| `descripcion` | text | |
| `gerente_id` | UUID | FK → User (rol con permiso para gestionar área). |
| `activa` | boolean | |
| `creada_en` | timestamp | |

#### Tabla `user_area_assignments` — Pertenencia y reporte

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `user_id` | UUID | FK → User |
| `area_id` | UUID | FK → Area |
| `reporta_a` | UUID | FK → User (su jefe directo) |
| `activo` | boolean | |
| `asignado_en` | timestamp | |

#### Tabla `role_hierarchy_rules` — Reglas dinámicas de reporte (NUEVA)

Esta tabla define qué roles pueden reportar a qué otros roles.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `child_role_id` | UUID | FK → Role (rol del subordinado) |
| `parent_role_id` | UUID | FK → Role (rol del jefe) |
| `area_required` | boolean | Si requiere que ambos estén en la misma área |
| `active` | boolean | Si la regla está activa |

#### Reglas de jerarquía por defecto (predefinidas, mas no obligatorias)

| Rol subordinado | Puede reportar a | Area required |
|----------------|------------------|---------------|
| **Gerente** | (Sin jefe) | - |
| **Coordinador** | Gerente | false |
| **Ingeniero** | Coordinador, Gerente | true |
| **Técnico** | Coordinador, Gerente | true |
| **Asistente** | Coordinador, Gerente | true |
| **Observer** | Cualquier usuario | false |

> **Nota:** Estas reglas son editables desde la UI de administración.

#### Tabla `role_area_rules` — Roles permitidos por área (NUEVA)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `role_id` | UUID | FK → Role |
| `area_type` | string | Tipo de área o null para cualquier área |
| `max_users` | int | Límite de usuarios (null = sin límite) |
| `active` | boolean | |

---

### 4.4 Reglas de Asignación en Proyectos (Dinámico)

Las reglas de asignación en proyectos ahora son **dinámicas** y se configuran en la tabla `assignment_rules`. Esto permite modificar quién puede asignar trabajo a quién sin cambiar el código.

#### Tabla `assignment_rules`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Identificador único |
| `assignor_role_id` | UUID | FK → Role (rol que asigna) |
| `target_role_id` | UUID | FK → Role (rol que puede ser asignado) |
| `area_scope` | enum | `any`, `same_area`, `any_area_managed` |
| `active` | boolean | Si la regla está activa |
| `created_at` | timestamp | |
| `updated_at` | timestamp | |

#### Descripción de `area_scope`

| Valor | Comportamiento |
|-------|----------------|
| `any` | Puede asignar a cualquier usuario del sistema sin importar área |
| `same_area` | Solo puede asignar a usuarios de su misma área |
| `any_area_managed` | Puede asignar a cualquier usuario dentro de las áreas que gestiona |

#### Reglas por defecto (se crean automáticamente en migración, deribadas de roles predefinidos de Ejemplo)

| Assignor Role | Target Role | Area Scope | Descripción |
|---------------|--------------|------------|-------------|
| Admin | Any | any | Admin puede asignar a cualquier rol |
| Gerente | Any | any_area_managed | Gerente puede asignar a cualquier rol en sus áreas |
| Coordinador | Ingeniero, Técnico, Asistente | same_area | Coordinador asigna a sus subordinados directos |
| Ingeniero | Self | same_area | Solo puede asignarse trabajo a sí mismo |
| Asistente | Self | same_area | Solo puede asignarse trabajo a sí mismo |
| Técnico | Self | same_area | Solo puede asignarse trabajo a sí mismo |

> **Nota:** Estas reglas son las默认值 (default). Un Administrador puede modificarlas, agregar nuevas o desactivar existentes desde la UI de administración.

---

### 4.5 Sistema de Permisos Dinámico

El sistema de permisos es **100% dinámico**. No hay permisos hardcoded en el código. Todos los permisos se almacenan en la base de datos y pueden ser modificados en tiempo real desde la UI de administración.

#### 4.5.1 Tabla de Permisos (`permissions`)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Identificador único |
| `name` | string | Nombre técnico del permiso (e.g., `projects.create`) |
| `display_name` | string | Nombre para mostrar en UI |
| `description` | text | Descripción del permiso |
| `category` | string | Categoría para agrupar (e.g., "Proyectos", "Usuarios", "Tareas") |
| `module` | string | Módulo al que pertenece |
| `active` | boolean | Si el permiso está activo |
| `created_at` | timestamp | |
| `updated_at` | timestamp | |

#### Permisos definidos por defecto

| Permiso | Categoría | Módulo | Descripción |
|---------|-----------|--------|-------------|
| `users.manage` | Usuarios | Admin | Gestionar usuarios y roles |
| `users.create` | Usuarios | Admin | Crear nuevos usuarios |
| `users.edit` | Usuarios | Admin | Editar usuarios existentes |
| `users.delete` | Usuarios | Admin | Eliminar usuarios |
| `roles.manage` | Usuarios | Admin | Gestionar roles y permisos |
| `areas.manage` | Áreas | Admin | Gestionar áreas |
| `areas.assign` | Áreas | Admin | Asignar usuarios a áreas |
| `projects.create` | Proyectos | General | Crear nuevos proyectos |
| `projects.delete` | Proyectos | General | Eliminar proyectos |
| `projects.view_all` | Proyectos | General | Ver todos los proyectos del sistema |
| `projects.view_own` | Proyectos | General | Ver proyectos de su área |
| `projects.edit` | Proyectos | General | Editar configuración de proyecto |
| `phases.create` | Fases | Proyecto | Crear fases en proyectos |
| `phases.edit` | Fases | Proyecto | Editar fases |
| `phases.delete` | Fases | Proyecto | Eliminar fases |
| `tasks.create` | Tareas | Proyecto | Crear tareas |
| `tasks.edit` | Tareas | Proyecto | Editar tareas |
| `tasks.delete` | Tareas | Proyecto | Eliminar tareas |
| `tasks.assign` | Tareas | Proyecto | Asignar tareas a usuarios |
| `activities.create` | Actividades | Tarea | Crear actividades |
| `activities.edit` | Actividades | Tarea | Editar actividades |
| `activities.delete` | Actividades | Tarea | Eliminar actividades |
| `activities.assign` | Actividades | Tarea | Asignar actividades |
| `timelog.create` | Tiempo | General | Registrar horas |
| `timelog.view_own` | Tiempo | General | Ver sus propios registros |
| `timelog.view_team` | Tiempo | General | Ver registros de su equipo/área |
| `comments.create` | Comentarios | General | Crear comentarios |
| `comments.edit_own` | Comentarios | General | Editar sus propios comentarios |
| `comments.delete_own` | Comentarios | General | Eliminar sus comentarios |
| `reports.export` | Reportes | General | Exportar reportes |
| `notifications.manage` | Notificaciones | Admin | Configurar notificaciones del sistema |

#### 4.5.2 Tabla de Roles (`roles`)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Identificador único |
| `name` | string | Nombre técnico del rol (e.g., `admin`, `gerente`) |
| `display_name` | string | Nombre para mostrar en UI |
| `description` | text | Descripción del rol |
| `level` | int | Nivel jerárquico (1 = máximo poder) |
| `is_system` | boolean | Si es un rol del sistema (no eliminable) |
| `active` | boolean | Si el rol está activo |
| `created_at` | timestamp | |
| `updated_at` | timestamp | |

#### Roles por defecto (se crean automáticamente)

| Rol | Level | is_system | Descripción |
|-----|-------|-----------|-------------|
| admin | 1 | true | Acceso total al sistema |
| gerente | 2 | true | Gestiona áreas y proyectos |
| coordinador | 3 | true | Coordina equipos dentro de un área |
| ingeniero | 4 | true | Ejecuta tareas técnicas |
| asistente | 4 | true | Apoya la ejecución de tareas |
| tecnico | 4 | true | Ejecuta actividades asignadas |
| observer | 5 | true | Solo lectura |

#### 4.5.3 Relación Roles-Permisos (`role_permissions`)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Identificador único |
| `role_id` | UUID | FK → Role |
| `permission_id` | UUID | FK → Permission |
| `granted` | boolean | Si el permiso está concedido |
| `created_at` | timestamp | |
| `created_by` | UUID | FK → User (quién concedió) |

> **Nota:** Esta tabla permite modificar permisos de cada rol en tiempo real. Un Admin puede agregar o quitar permisos a cualquier rol desde la UI.

#### Permisos por rol por defecto

| Rol | Permisos asignados (por defecto) |
|-----|----------------------------------|
| **Admin** | Todos los permisos (`*`) |
| **Gerente** | `projects.create`, `projects.delete`, `projects.view_all`, `projects.edit`, `phases.*`, `tasks.*`, `activities.*`, `timelog.*`, `comments.*`, `reports.export`, `areas.assign`, `users.create`, `users.edit`, `areas.manage` |
| **Coordinador** | `projects.view_own`, `projects.edit`, `phases.*`, `tasks.*`, `activities.*`, `timelog.*`, `comments.*`, `reports.export` (área solo), `timelog.view_team` |
| **Ingeniero** | `projects.view_own`, `tasks.create`, `tasks.edit`, `tasks.assign` (solo a sí mismo), `activities.*`, `timelog.*`, `comments.*` |
| **Asistente** | `projects.view_own`, `tasks.create`, `tasks.edit`, `activities.*`, `timelog.*`, `comments.*` |
| **Técnico** | `projects.view_own`, `activities.edit` (asignadas), `timelog.*`, `comments.*` |
| **Observer** | `projects.view_own`, `comments.create` (solo lectura de todo) |

#### 4.5.4 API de Gestión de Permisos

El sistema expondrá endpoints para gestionar roles y permisos dinámicamente:

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/permissions` | Listar todos los permisos disponibles |
| GET | `/api/roles` | Listar todos los roles |
| GET | `/api/roles/:id/permissions` | Obtener permisos de un rol |
| PATCH | `/api/roles/:id/permissions` | Actualizar permisos de un rol (asignar/quitar) |
| POST | `/api/roles` | Crear nuevo rol |
| PATCH | `/api/roles/:id` | Editar rol |
| DELETE | `/api/roles/:id` | Eliminar rol (solo si no es system y no tiene usuarios) |
| GET | `/api/assignment-rules` | Listar reglas de asignación |
| POST | `/api/assignment-rules` | Crear regla de asignación |
| PATCH | `/api/assignment-rules/:id` | Editar regla |
| DELETE | `/api/assignment-rules/:id` | Eliminar regla |

#### 4.5.5 Validación de Permisos en Runtime

El middleware de autorización consultará la tabla `role_permissions` para validar si el usuario tiene el permiso requerido. Ejemplo de flujo:

```
1. Request llega a endpoint `/api/projects` (POST)
2. Middleware extrae token JWT → obtiene user_id y role_id
3. Se consulta cache (o DB) para obtener permisos del rol
4. Se verifica si `projects.create` está en los permisos
5. Si tiene permiso → continua; si no → 403 Forbidden
```

> **Importante:** Para optimizar, los permisos del rol se cachean en Redis o en memoria (con TTL configurable) para evitar consultar la BD en cada request.

#### 4.5.6 Interfaz de Administración

La UI de administración incluirá:

- **Gestión de Roles:**
  - Listar roles con su nivel y estado
  - Crear nuevo rol (nombre, display_name, nivel)
  - Editar rol
  - Eliminar rol (solo si no es system y no tiene usuarios asignados)
  - Ver cuántos usuarios tienen cada rol

- **Gestión de Permisos:**
  - Listar permisos por categoría
  - Ver qué roles tienen cada permiso
  - Activar/desactivar permisos

- **Asignación de Permisos a Roles:**
  - Interfaz tipo checklist para seleccionar permisos por rol
  - Botón "Guardar cambios" para persistir
  - Historial de cambios (quién cambió qué y cuándo)

- **Gestión de Reglas de Asignación:**
  - Similar a permisos, permite configurar quién puede asignar a quién
  - Validación visual de jerarquía (evitar ciclos inválidos)

---

### 4.6 Descripción de Roles

**Admin** — Acceso total al sistema. Gestiona usuarios, roles, áreas y configuración global. Ve y edita cualquier proyecto. Normalmente es el responsable técnico del sistema.

**Gerente** — Gestiona una o varias áreas. Crea y cierra proyectos, asigna trabajo a cualquier persona dentro de sus áreas, revisa métricas ejecutivas y genera reportes. Es el jefe directo de los Coordinadores de sus áreas y puede serlo también de Asistentes.

**Coordinador** — Pertenece a un área y reporta a su Gerente. Responsable operativo de proyectos dentro de su área. Crea fases, tareas y asigna actividades a los Ingenieros, Técnicos y Asistentes que reportan directamente a él.

**Ingeniero** — Mismo nivel que Asistente. Ejecuta tareas técnicas, crea y edita actividades, registra horas y actualiza estados. Reporta a un Coordinador específico. Enfocado en trabajo técnico de ejecución.

**Asistente** — Mismo nivel que Ingeniero. Apoya la ejecución de tareas, crea y edita actividades, registra horas. Puede reportar a su Coordinador o directamente al Gerente del área según la configuración organizacional.

**Técnico** — Nivel operativo. Ejecuta actividades asignadas por su Coordinador o Gerente. Actualiza estados, registra horas y comenta. No crea tareas de forma autónoma.

**Observer** — Solo lectura. Ve proyectos y su avance sin poder modificar nada. Útil para dirección, clientes internos u observadores externos.

---


## 5. Jerarquía de Trabajo

```
Workspace
└── Proyecto
    └── Fase (ej. Desarrollo, Testing, Implementación, Liberación)
        └── Tarea (ej. Frontend, Backend, Base de datos)
            └── Actividad (ej. API Caller, Botones en layout principal)
```

### 5.1 Proyecto

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | Identificador único |
| `nombre` | string | Nombre del proyecto |
| `descripción` | text | Descripción general |
| `fecha_inicio` | date | Inicio planeado |
| `fecha_fin_estimada` | date | Fin planeado |
| `fecha_fin_real` | date | Fecha de cierre real |
| `estado` | enum | Ver sección de Banderas |
| `miembros` | relation | Usuarios asignados al proyecto |
| `color` | hex | Color identificador del proyecto en la UI |
| `creado_por` | UUID | Usuario que creó el proyecto |

### 5.2 Fase

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `proyecto_id` | UUID | Referencia al proyecto padre |
| `nombre` | string | Nombre de la fase |
| `descripción` | text | |
| `orden` | int | Posición dentro del proyecto (drag & drop) |
| `fecha_inicio` | date | |
| `fecha_fin_estimada` | date | |
| `fecha_fin_real` | date | |
| `estado` | enum | Bandera de progreso |

### 5.3 Tarea

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `fase_id` | UUID | Referencia a la fase padre |
| `nombre` | string | |
| `descripción` | text | |
| `asignados` | relation[] | Uno o más usuarios (relación N:M) |
| `horas_estimadas` | decimal | Tiempo estimado en horas |
| `horas_reales` | decimal | Acumulado de horas registradas |
| `fecha_inicio` | date | |
| `fecha_fin_estimada` | date | |
| `fecha_fin_real` | date | |
| `estado` | enum | Bandera de progreso |
| `prioridad` | enum | Low / Medium / High / Critical |
| `etiquetas` | string[] | Tags libres |
| `orden` | int | Para drag & drop en Kanban |

### 5.4 Actividad

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `tarea_id` | UUID | Referencia a la tarea padre |
| `nombre` | string | |
| `descripción` | text | |
| `asignados` | relation[] | Usuarios asignados |
| `horas_estimadas` | decimal | |
| `horas_reales` | decimal | |
| `fecha_inicio` | date | |
| `fecha_fin_estimada` | date | |
| `fecha_fin_real` | date | |
| `estado` | enum | |
| `orden` | int | Posición dentro de la tarea |

---

## 6. Sistema de Banderas (Estados)

Aplicable a Fases, Tareas y Actividades.

| Bandera | Color sugerido | Descripción |
|---------|---------------|-------------|
| `not_started` | Gris | Aún no iniciada |
| `in_progress` | Azul | En desarrollo activo |
| `in_review` | Amarillo | Esperando revisión / aprobación |
| `blocked` | Rojo | Bloqueada por dependencia o problema |
| `finished` | Verde | Completada y aprobada |
| `dropped` | Gris oscuro | Descartada / cancelada |
| `on_hold` | Naranja | En pausa temporalmente |

> **Sugerencia adicional:** Implementar transiciones de estado con validaciones opcionales (ej. no puede pasar a `finished` si tiene actividades `in_progress`).

---

## 7. Funcionalidades Principales

### 7.1 Kanban

- Un tablero Kanban **por usuario**, mostrando todas las tareas y actividades que tiene asignadas (independientemente del proyecto).
- Las columnas del Kanban corresponden a las banderas de estado.
- Si una tarea tiene múltiples asignados, **aparece en el Kanban de cada uno** de ellos.
- Drag & drop entre columnas para cambiar el estado.
- Filtros por: proyecto, fase, prioridad, etiqueta, fecha límite.
- Vista compacta y vista expandida por tarjeta.

### 7.2 Diagrama de Gantt

- Un Gantt **por proyecto**, con barras para fases y tareas.
- Muestra fecha inicio → fecha fin estimada.
- Indicador visual de avance real (porcentaje basado en horas reales / estimadas, o actividades completadas).
- Posibilidad de expandir una fase para ver sus tareas dentro del Gantt.
- Soporte para dependencias entre tareas (bloqueadores).
- Export a imagen o PDF.

### 7.3 Línea de Tiempo de Avance

- Vista tipo "burndown" o "timeline" por proyecto.
- Muestra el avance acumulado semana a semana.
- Compara progreso estimado vs. real.
- Identifica visualmente semanas con desvíos.

### 7.4 Registro de Tiempo

- Cada miembro puede registrar horas trabajadas en una tarea o actividad.
- El campo `horas_reales` se actualiza automáticamente con la suma de los registros.
- Historial de registros de tiempo por elemento.
- Reporte de horas por miembro, por proyecto, por período.

### 7.5 Comentarios

- Sistema de comentarios en cascada en Tareas y Actividades.
- Soporte de menciones `@usuario`.
- Notificaciones internas cuando alguien te menciona o comenta en algo asignado a ti.
- Historial de comentarios con timestamp y autor.

### 7.6 Panel de Proyecto (Dashboard)

- Vista general del proyecto: % de avance total, fases activas, tareas vencidas.
- Métricas: horas estimadas totales, horas reales acumuladas, desvío.
- Lista de tareas próximas a vencer (en los próximos 7 días).
- Actividad reciente del equipo (feed de cambios).

### 7.7 Dashboard Personal (Home)

- Resumen de las tareas del usuario: cuántas activas, cuántas vencidas, cuántas completadas esta semana.
- Acceso rápido a sus tareas más próximas.
- Mini Kanban personal.

---

## 8. Sistema de Notificaciones

### 8.1 Arquitectura General

El sistema de notificaciones se construye **completamente sobre PostgreSQL**, sin necesidad de Redis u otras colas externas. Se usa **pg-boss**, una librería de job queue que utiliza tablas de PostgreSQL para persistir y procesar trabajos de forma fiable.

```
Evento ocurre en el sistema
        │
        ▼
Backend emite evento (asignación, comentario, cambio de estado, etc.)
        │
        ├──► Notificación interna → INSERT en tabla `notifications`
        │                              └──► Socket.io la entrega en tiempo real
        │
        └──► Job encolado en pg-boss → Worker procesa el job
                                           └──► Nodemailer envía el correo
```

### 8.2 Tabla de Notificaciones Internas

Las notificaciones in-app se almacenan en PostgreSQL y se entregan en tiempo real via Socket.io.

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | UUID | |
| `user_id` | UUID | Destinatario |
| `tipo` | enum | Ver tipos de notificación |
| `titulo` | string | Texto corto del título |
| `mensaje` | text | Detalle de la notificación |
| `entidad_tipo` | enum | `task`, `activity`, `project`, `comment` |
| `entidad_id` | UUID | ID del elemento relacionado |
| `leida` | boolean | Si el usuario ya la leyó |
| `creada_en` | timestamp | |

### 8.3 Tipos de Notificaciones

| Tipo (enum) | Cuándo se dispara | Canal |
|-------------|-------------------|-------|
| `task_assigned` | Se asigna una tarea a un usuario | Interno + Email |
| `activity_assigned` | Se asigna una actividad a un usuario | Interno + Email |
| `task_due_soon` | Tarea vence en N días (configurable) | Interno + Email |
| `activity_due_soon` | Actividad vence en N días | Interno + Email |
| `task_overdue` | Tarea ya venció y no está terminada | Interno + Email |
| `activity_overdue` | Actividad ya venció | Interno + Email |
| `task_status_changed` | El estado de una tarea cambia | Solo Interno |
| `comment_mention` | Alguien te menciona con `@` | Interno + Email |
| `comment_on_your_task` | Comentario en tarea/actividad asignada a ti | Solo Interno |
| `task_unassigned` | Te removieron de una tarea | Solo Interno |
| `project_added` | Fuiste agregado a un proyecto | Interno + Email |

### 8.4 Sistema de Recordatorios (Jobs con pg-boss)

Los recordatorios son jobs programados que pg-boss ejecuta en segundo plano. El worker de Node.js los procesa y envía el correo correspondiente.

**Cuándo se programan los jobs:**
- Al crear o modificar la `fecha_fin_estimada` de una tarea o actividad, se cancela el job anterior (si existe) y se crea uno nuevo.
- Al marcar una tarea como `finished` o `dropped`, se cancelan sus jobs pendientes.

**Jobs definidos:**

| Job | Cuándo se ejecuta | Descripción |
|-----|-------------------|-------------|
| `reminder_3_days` | 3 días antes del vencimiento | Recordatorio anticipado |
| `reminder_1_day` | 1 día antes del vencimiento | Recordatorio urgente |
| `reminder_day_of` | El mismo día del vencimiento | Alerta de vencimiento hoy |
| `overdue_check` | Diariamente a las 8:00 AM | Revisa ítems vencidos y sin terminar, envía alertas |
| `weekly_summary` | Lunes a las 7:00 AM | Resumen semanal por usuario: tareas activas, vencidas, próximas |

> **Sugerencia:** Hacer los intervalos de recordatorio configurables por usuario (ej. "Avísame 5 días antes" en sus preferencias) y agregar un resumen semanal de carga de trabajo cada lunes.

### 8.5 Correo Electrónico (Nodemailer)

El sistema usa **Nodemailer** conectado al servidor SMTP empresarial (relay interno o servidor de correo propio). No se depende de servicios externos como SendGrid.

**Configuración:**
```
SMTP_HOST=mail.empresa.com
SMTP_PORT=587
SMTP_USER=proyectos@empresa.com
SMTP_PASS=****
SMTP_FROM="ProjectFlow <proyectos@empresa.com>"
```

**Estructura de un correo de asignación:**
- **Asunto:** `[ProjectFlow] Se te asignó: "API Caller" en Proyecto Web`
- **Cuerpo:** Nombre del ítem, proyecto, fase, fecha límite, prioridad, enlace directo al ítem, botón de acción.

**Estructura de un correo de recordatorio:**
- **Asunto:** `[ProjectFlow] ⚠️ Vence mañana: "Botones en layout principal"`
- **Cuerpo:** Nombre, estado actual, horas estimadas vs. reales, enlace directo.

### 8.6 Preferencias de Notificación por Usuario

Cada usuario puede configurar qué notificaciones recibe y por qué canal desde su perfil:

| Preferencia | Opciones |
|-------------|----------|
| Notificaciones in-app | Activar / Desactivar por tipo |
| Notificaciones por correo | Activar / Desactivar por tipo |
| Anticipación de recordatorios | 1 día / 2 días / 3 días / 5 días / 1 semana |
| Resumen semanal por correo | Sí / No |
| Horario de no molestar | Rango de horas donde no se envían correos |

---



| Funcionalidad | Prioridad sugerida | Justificación |
|--------------|-------------------|---------------|
| **Dependencias entre tareas** | Alta | Esencial para Gantt realista |
| **Notificaciones por email** | Media | Alertas fuera del sistema |
| **Modo oscuro** | Media | UX premium, bajo costo |
| **Integración con GitHub / GitLab** | Media | Link commits a tareas |
| **Templates de proyecto** | Alta | Reutilizar estructuras comunes |
| **Automatizaciones** | Baja | Ej. "Cuando tarea A termine, iniciar B" |
| **Reportes exportables (PDF/Excel)** | Alta | Para presentar a stakeholders |
| **API pública** | Baja | Integración con otras herramientas |
| **Vistas de carga de trabajo** | Alta | Ver qué tan ocupado está cada miembro |
| **Vista de calendario** | Media | Ver tareas por día/semana/mes |
| **Checklist dentro de actividades** | Media | Sub-pasos ligeros sin crear estructura extra |
| **Historial de cambios (audit log)** | Alta | Trazabilidad de quién cambió qué |
| **Sistema de permisos granular** | Media | Control por proyecto o por rol |

---

## 9. Arquitectura de la Aplicación

### 9.1 Estructura de carpetas sugerida

```
projectflow/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   ├── notification.service.ts
│   │   │   ├── email.service.ts        # Nodemailer
│   │   │   └── reminder.worker.ts      # pg-boss workers
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.ts      # Verifica JWT
│   │   │   └── role.middleware.ts      # Verifica permisos por rol
│   │   ├── models/        
│   │   └── utils/
│   └── server.ts
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── kanban/
    │   │   ├── gantt/
    │   │   ├── timeline/
    │   │   ├── project/
    │   │   ├── notifications/          # Bell + panel de notificaciones
    │   │   └── shared/
    │   ├── pages/
    │   │   ├── Login.tsx
    │   │   └── ...
    │   ├── hooks/
    │   ├── context/
    │   │   ├── AuthContext.tsx          # Usuario activo, rol, permisos
    │   │   └── NotificationContext.tsx  # Socket.io listener
    │   ├── services/       # API calls
    │   ├── types/          # TypeScript interfaces
    │   └── styles/         # CSS global + variables
    └── public/
```

### 9.2 Principales endpoints REST

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login con email + password, retorna tokens |
| POST | `/api/auth/refresh` | Renueva Access Token con Refresh Token |
| POST | `/api/auth/logout` | Invalida el Refresh Token |
| GET | `/api/users` | Listar usuarios (requires `users.view` permission) |
| POST | `/api/users` | Crear usuario (requires `users.create` permission) |
| PATCH | `/api/users/:id/role` | Cambiar rol de usuario (requires `users.manage` permission) |
| GET | `/api/projects` | Listar proyectos del workspace |
| POST | `/api/projects` | Crear proyecto |
| GET | `/api/projects/:id` | Detalle de proyecto |
| GET | `/api/projects/:id/phases` | Fases del proyecto |
| POST | `/api/phases` | Crear fase |
| GET | `/api/phases/:id/tasks` | Tareas de una fase |
| POST | `/api/tasks` | Crear tarea |
| PATCH | `/api/tasks/:id` | Actualizar tarea (estado, asignados, etc.) |
| GET | `/api/tasks/:id/activities` | Actividades de una tarea |
| POST | `/api/activities` | Crear actividad |
| GET | `/api/users/:id/kanban` | Tareas asignadas al usuario (Kanban) |
| POST | `/api/time-logs` | Registrar horas en tarea/actividad |
| POST | `/api/comments` | Crear comentario |
| GET | `/api/projects/:id/gantt` | Datos para el Gantt |
| GET | `/api/notifications` | Notificaciones del usuario autenticado |
| PATCH | `/api/notifications/:id/read` | Marcar notificación como leída |
| PATCH | `/api/notifications/read-all` | Marcar todas como leídas |
| GET | `/api/users/me/preferences` | Preferencias de notificación |
| PATCH | `/api/users/me/preferences` | Actualizar preferencias de notificación |

---

## 10. Modelo de Datos (Relaciones clave)

```
── Organización ──────────────────────────────────────────────────────
Area ──── N:1 ──── User[Gerente]       (gerente_id: un gerente por área)
Area ──── 1:N ──── UserAreaAssignment
User ──── 1:N ──── UserAreaAssignment  (un área por usuario operativo)
User.reporta_a ─── FK → User           (cadena de mando directa)

── Usuarios y Sesiones ───────────────────────────────────────────────
User ──── 1:N ──── RefreshToken
User ──── 1:N ──── Notification        (destinatario)
User ──── 1:1 ──── NotifPreferences

── Proyectos ─────────────────────────────────────────────────────────
Project ─ N:M ──── User                (tabla: project_members)
Project ─ 1:N ──── Phase
Phase ─── 1:N ──── Task
Task ──── 1:N ──── Activity
Task ──── N:M ──── User                (tabla: task_assignments)
Activity ─ N:M ─── User               (tabla: activity_assignments)
Task ──── 1:N ──── Comment
Task ──── 1:N ──── TimeLog
Activity ─ 1:N ─── TimeLog
User ──── 1:N ──── TimeLog
```

**Tabla `areas`**
```
id | nombre | descripcion | gerente_id (FK→User) | activa | creada_en
```

**Tabla `user_area_assignments`** — núcleo de la cadena de mando
```
id | user_id (FK→User) | area_id (FK→Area) | reporta_a (FK→User) | activo | asignado_en
```
El campo `reporta_a` define la relación jefe-subordinado directa. El sistema valida que el usuario en `reporta_a` tenga un rol de nivel inferior (menor nivel = mayor autoridad) según las reglas de jerarquía configuradas en la base de datos.

**Tabla `refresh_tokens`**
```
id | user_id | token_hash | expira_en | creado_en | revocado
```

**Tabla `notification_preferences`**
```
id | user_id | tipo_notif | canal_email | canal_interno | anticipacion_dias
```

**Tablas auto-generadas por pg-boss:** `pgboss.job`, `pgboss.schedule`, `pgboss.archive`

---

## 11. Criterios de Aceptación MVP

Para considerar el MVP listo para uso interno, deben estar funcionales:

**Autenticación y Roles**
- [ ] Login con email + contraseña (JWT + Refresh Token)
- [ ] Logout e invalidación de sesión
- [ ] Middleware de autenticación en todos los endpoints protegidos
- [ ] Middleware de autorización por rol
- [ ] CRUD de usuarios (administradores)
- [ ] Asignación de roles

**Estructura Organizacional**
- [ ] CRUD de Áreas (administradores)
- [ ] Asignación de roles de sistema a Área (según configuración)
- [ ] Asignación de otros roles a Área
- [ ] Asignación de `reporta_a` para cada usuario (cadena de mando)
- [ ] Validación de que solo se puede asignar trabajo a subordinados directos o del área

**Gestión de Trabajo**
- [ ] CRUD completo de Proyectos, Fases, Tareas y Actividades
- [ ] Asignación de usuarios a Tareas y Actividades (multi-miembro)
- [ ] Sistema de Banderas con drag & drop en Kanban
- [ ] Kanban personal por usuario
- [ ] Gantt básico por proyecto (fases + tareas)
- [ ] Registro de horas por tarea/actividad
- [ ] Comentarios en tareas

**Notificaciones**
- [ ] Notificaciones internas in-app (Bell con contador)
- [ ] Entrega en tiempo real via Socket.io
- [ ] Email al asignar tarea o actividad
- [ ] Recordatorios automáticos por pg-boss (1 día antes, día de vencimiento)
- [ ] Job diario de ítems vencidos

**General**
- [ ] Dashboard de proyecto con métricas básicas
- [ ] Pantalla de preferencias de notificación por usuario

---

## 12. Consideraciones de UX/UI

- Paleta de colores: diseño oscuro profesional o modo claro/oscuro desde el inicio.
- Cada proyecto tiene un color propio para identificarlo fácilmente en vistas cross-proyecto.
- Las tarjetas del Kanban muestran: nombre, proyecto/fase, asignados (avatares), fecha límite, bandera.
- Las barras del Gantt cambian de color según el estado (verde = en tiempo, rojo = retrasado).
- El sistema debe funcionar bien en pantallas de 1920×1080 como resolución base.

---

## 13. Definición de "Hecho" (Definition of Done)

Una tarea o actividad se considera `finished` cuando:
1. Todas sus sub-actividades (si las tiene) están en estado `finished`.
2. Las horas reales han sido registradas.
3. Al menos un comentario de cierre o aprobación existe (opcional, configurable).

---

*Este documento es un punto de partida vivo. Se recomienda versionarlo junto al repositorio del proyecto y actualizarlo conforme el equipo defina o descarte funcionalidades durante el desarrollo.*