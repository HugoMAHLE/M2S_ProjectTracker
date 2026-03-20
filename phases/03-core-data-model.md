# 3. Core Data Model

## 2. Phase description
Implementation of organizational structure (areas, user assignments) and hierarchical work management (Projects → Phases → Tasks → Activities) with full CRUD operations.

## 3. Phase activities
- [ ] Areas CRUD (create, read, update, delete areas)  
  Create endpoints for creating, reading, updating, and deleting areas, implement area validation (unique name, required fields), add area listing with search and filtering. Implement `areas` table with fields: id, nombre, descripcion, gerente_id (FK→User), activa, creada_en.
- [ ] User-area assignments with manager relationships  
  Create endpoints to assign users to areas with specific roles, implement relationship validation, create queries to get users by area and areas by user. Implement `user_area_assignments` table: id, user_id, area_id, reporta_a (FK→User), activo, asignado_en.
- [ ] Implement "reporta_a" (reports to) chain  
  Build the organizational hierarchy chain based on role levels stored in database (lower level = higher authority), implement recursive queries for reporting chain traversal, create endpoints to get direct reports and full organizational tree. The chain should be dynamic based on role levels.
- [ ] Role hierarchy rules setup  
  Implement `role_hierarchy_rules` table: id, child_role_id, parent_role_id, area_required, active. Create rules that define dynamic role relationships based on role levels (roles with lower level can have higher-level roles as parents).
- [ ] Role area rules setup  
  Implement `role_area_rules` table: id, role_id, area_type, max_users, active. Create rules that define which roles can exist in which area types, set maximum user limits per role per area.
- [ ] Validation of reporting chain  
  Implement validation to ensure proper reporting chain based on role hierarchy rules in database: higher-level roles can report to lower-level roles within the same area. Validate that role hierarchy rules are enforced on user assignments.
- [ ] Project CRUD with member assignments  
  Create full CRUD for projects, implement project member assignment with roles, add project status workflow (planning, active, completed, archived), create project filtering and search.
- [ ] Phase/Task/Activity CRUD with ordering and drag-drop  
  Create CRUD for phases, tasks, and activities in hierarchical structure, implement ordering system for drag-drop reordering, add bulk operations for reordering, ensure parent-child relationships are maintained.
- [ ] Multi-user assignment to tasks/activities  
  Create endpoints to assign multiple users to tasks and activities, implement assignment tracking (assigned_by, assigned_at), add helper endpoints to get all tasks/activities for a user.

## 4. Phase deliverables
- Complete CRUD for Areas, Projects, Phases, Tasks, and Activities
- Organizational structure management with user-area assignments
- Hierarchical work structure with full ordering support
- Multi-user assignment system for tasks and activities
- Role hierarchy rules (role_hierarchy_rules table)
- Role area rules (role_area_rules table)
- Reporting chain validation based on dynamic role hierarchy
- Complete organizational hierarchy implementation

## 5. Phase timeline
- Start: 2026-04-07
- End: 2026-04-28
- Duration: 3 weeks
- Milestones:
  - Areas CRUD and user assignments — 2026-04-12
  - Reporting chain implementation — 2026-04-14
  - Role hierarchy and area rules — 2026-04-17
  - Project CRUD with members — 2026-04-20
  - Phase CRUD complete — 2026-04-23
  - Task and Activity CRUD with ordering — 2026-04-26
  - Multi-user assignment system — 2026-04-28

## 6. Phase dependencies
- Phase 2: Authentication Authorization (must have user and role system in place)

## 7. Phase risks
- Complex relational queries affecting performance — Mitigation: Add database indexes, implement caching where appropriate
- Data integrity issues with hierarchical data — Mitigation: Use transactions for multi-step operations, implement proper validation
- Ordering conflicts with concurrent edits — Mitigation: Implement optimistic locking, use version fields

## 8. Phase assumptions
- Users are already created through authentication system
- Roles and permissions are defined and working
- Database indexes will be added as needed for performance

## 9. Phase resources
- People/Roles: Full-stack developers, Backend developers
- Tools/Tech: PostgreSQL
- Environments: Development, staging
- Budget/Hours: 120 developer hours estimated

## 10. Phase approvals
- Approver(s): Tech Lead, Product Owner
- Acceptance criteria: All CRUD operations work correctly, hierarchical relationships are maintained, ordering persists correctly
