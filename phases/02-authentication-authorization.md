# 2. Authentication Authorization

## 2. Phase description
Implementation of authentication system with JWT + refresh tokens, role-based access control with dynamic roles, AND a COMPLETE Dynamic Permission System as specified in PDR sections 4.5.1 through 4.5.6.

## 3. Phase activities
- [ ] User login/logout with JWT and refresh tokens  
  Implement login endpoint that validates credentials and returns JWT access token and refresh token, implement logout endpoint that invalidates tokens, setup token refresh endpoint.
- [ ] Authentication middleware for protected routes  
  Create Express middleware that validates JWT tokens from Authorization header, handle token expiration and invalid token errors, attach user info to request object.
- [ ] Role-based authorization middleware  
  Create middleware that checks user roles against required roles for each endpoint, implement dynamic role hierarchy using the level field from database (roles with lower level have more authority), create decorator or helper functions for route protection.
- [ ] User CRUD operations for administrators  
  Create endpoints for administrators to create, read, update, and delete users, implement user validation (email format, password requirements), setup user listing with pagination and filtering.
- [ ] Role assignment system  
  Create endpoints to assign roles to users, implement role change history tracking, create admin interface for role management, ensure proper authorization checks.

### Dynamic Permission System (PDR 4.5)
- [ ] Create dynamic permissions table (`permissions`)  
  Implement database table with fields: id (UUID), name, display_name, description, category, module, active, created_at, updated_at. Include 30 default permissions covering users, roles, areas, projects, phases, tasks, activities, timelog, comments, reports, and notifications.
- [ ] Create roles table with dynamic fields (`roles`)  
  Extend existing roles table with: level (hierarchical int), is_system (boolean), active. Seed with default system roles that have configurable levels (see PDR section 4.2). The system roles should be dynamically manageable.
- [ ] Create role-permissions relationship table (`role_permissions`)  
  Implement junction table with fields: id (UUID), role_id (FK), permission_id (FK), granted (boolean), created_at, created_by (FK to User). Setup default permission assignments for each role.
- [ ] Create assignment rules table (`assignment_rules`)  
  Implement table with fields: id (UUID), assignor_role_id (FK), target_role_id (FK), area_scope (enum: any, same_area, any_area_managed), active, created_at, updated_at. Seed default assignment rules based on PDR section 4.3.
- [ ] Create permission categories and default permissions setup  
  Seed database with 30 default permissions organized by categories: Usuarios, Áreas, Proyectos, Fases, Tareas, Actividades, Tiempo, Comentarios, Reportes, Notificaciones. Setup default role-permission mappings.
- [ ] Implement GET /api/permissions endpoint  
  Create endpoint to list all available permissions with filtering by category, module, and active status. Include pagination support.
- [ ] Implement GET /api/roles/:id/permissions endpoint  
  Create endpoint to retrieve all permissions assigned to a specific role, include permission details and granted status.
- [ ] Implement PATCH /api/roles/:id/permissions endpoint  
  Create endpoint to update role permissions (assign/revoke). Handle permission validation, track changes with created_by.
- [ ] Implement POST /api/roles endpoint  
  Create endpoint to create new non-system roles with validation (unique name, valid level).
- [ ] Implement PATCH /api/roles/:id endpoint  
  Create endpoint to update role details (display_name, description, level, active). Prevent modification of system roles.
- [ ] Implement DELETE /api/roles/:id endpoint  
  Create endpoint to delete roles only if is_system=false and no users have this role assigned. Return appropriate error otherwise.
- [ ] Implement assignment rules API endpoints  
  Create endpoints: GET /api/assignment-rules (list all), POST /api/assignment-rules (create), PATCH /api/assignment-rules/:id (update), DELETE /api/assignment-rules/:id (delete). Validate role relationships and area_scope.
- [ ] Implement permission caching strategy  
  Setup Redis or in-memory cache for role permissions with configurable TTL. Implement cache invalidation on role/permission updates. Use cache-first approach in authorization middleware.
- [ ] Implement runtime permission validation middleware  
  Create middleware that extracts user role from JWT, checks permission cache, validates if user has required permission (e.g., projects.create), returns 403 if denied. Support both role-level and permission-level checks.
- [ ] Create Admin UI for managing roles and permissions  
  Build admin interface with: role management (CRUD), permission management by category, role-permission assignment checklist, assignment rules management, user count per role display, change history tracking.
- [ ] Integrate dynamic permissions with existing JWT authentication  
  Extend JWT payload to include role_id, modify authentication middleware to load permissions, ensure permission checks work seamlessly with existing role hierarchy.

## 4. Phase deliverables
- Login system with JWT access tokens and refresh token rotation
- Authentication middleware for protecting backend routes
- Role-based access control with configurable system roles
- User management CRUD operations for administrators
- Dynamic permissions table with 30 default permissions
- Role-permissions relationship table for runtime permission management
- Assignment rules table for dynamic work assignment
- Complete permission management API endpoints
- Assignment rules CRUD API
- Permission caching system (Redis/in-memory)
- Runtime permission validation middleware
- Admin UI for roles and permissions management

## 5. Phase timeline
- Start: 2026-03-24
- End: 2026-04-21
- Duration: 4 weeks
- Milestones:
  - JWT + refresh token login system — 2026-03-28
  - Authentication middleware complete — 2026-03-31
  - Role-based authorization implemented — 2026-04-03
  - User management CRUD complete — 2026-04-07
  - Dynamic permissions tables (permissions, roles, role_permissions, assignment_rules) — 2026-04-10
  - Permission API endpoints complete — 2026-04-14
  - Assignment rules API complete — 2026-04-16
  - Permission caching and runtime validation — 2026-04-18
  - Admin UI for roles/permissions — 2026-04-21

## 6. Phase dependencies
- Phase 1: Foundation Infrastructure (must have database schema and backend running)

## 7. Phase risks
- Token security vulnerabilities — Mitigation: Use short-lived access tokens (15 min), implement refresh token rotation, store tokens securely (httpOnly cookies)
- Role permission escalation — Mitigation: Implement strict role hierarchy checks, log all role changes
- Session management issues — Mitigation: Implement proper logout that invalidates tokens, handle token revocation
- Permission cache consistency — Mitigation: Implement cache invalidation on permission changes, use short TTL (5-15 min)
- Database performance with permission checks — Mitigation: Use caching, optimize queries with indexes
- Circular assignment rules — Mitigation: Validate assignment rules before saving, prevent self-assignment loops

## 8. Phase assumptions
- User credentials will be provided or self-registration will be allowed
- Role permissions are clearly defined in the PDR
- SSL/TLS will be used in production
- Redis or in-memory caching is available for permission caching
- Admin users understand permission concepts for UI management

## 9. Phase resources
- People/Roles: Backend developers, Security specialist, Frontend developer (for Admin UI)
- Tools/Tech: JWT, bcrypt, express-validator, Redis (for caching)
- Environments: Development, staging
- Budget/Hours: 160 developer hours estimated

## 10. Phase approvals
- Approver(s): Tech Lead, Security Lead
- Acceptance criteria: All authentication flows work correctly, role-based access properly restricts endpoints, dynamic permission system fully functional, Admin can manage roles and permissions via UI, security audit passes
