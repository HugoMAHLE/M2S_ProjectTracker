# 4. Kanban Board

## 2. Phase description
Personal Kanban board per user showing assigned tasks/activities with drag-drop status changes and filtering capabilities.

## 3. Phase activities
- [ ] Personal Kanban view showing assigned items  
  Create React component to display Kanban board with columns for each status (Pendiente, En Progreso, Bloqueado, Completado), fetch only tasks/activities assigned to current user, implement real-time updates when assignments change.
- [ ] Drag-drop status changes  
  Implement drag-and-drop functionality using react-beautiful-dnd or @dnd-kit, update status in database on drop, implement optimistic UI updates, handle drag cancel and rollback.
- [ ] Filters by project/phase/priority/date  
  Create filter sidebar with options for project, phase, priority (Alta, Media, Baja), due date range, implement filter state management, add clear filters button, persist filter preferences.
- [ ] Status column customization  
  Allow users to show/hide status columns, implement column reordering, save user preferences in database, provide default column layout.

## 4. Phase deliverables
- Personal Kanban board with all assigned tasks/activities
- Drag-and-drop status change functionality
- Comprehensive filtering system (project, phase, priority, date)
- Customizable column layout per user

## 5. Phase timeline
- Start: 2026-04-28
- End: 2026-05-12
- Duration: 2 weeks
- Milestones:
  - Personal Kanban view complete — 2026-05-02
  - Drag-drop functionality implemented — 2026-05-06
  - Filters by project/phase/priority/date — 2026-05-09
  - Column customization working — 2026-05-12

## 6. Phase dependencies
- Phase 3: Core Data Model (must have tasks, activities, and assignments working)

## 7. Phase risks
- Performance issues with many tasks — Mitigation: Implement virtualization for large lists, add pagination if needed
- Drag-drop conflicts with concurrent updates — Mitigation: Implement proper state synchronization, show conflicts to user
- Filter performance — Mitigation: Implement efficient database queries, add indexes on filter fields

## 8. Phase assumptions
- Task and Activity data model is complete with status field
- User assignments are properly tracked
- Real-time updates will be added in Phase 8

## 9. Phase resources
- People/Roles: Frontend developers, UX designer
- Tools/Tech: React, @dnd-kit or react-beautiful-dnd
- Environments: Development, staging
- Budget/Hours: 80 developer hours estimated

## 10. Phase approvals
- Approver(s): Product Owner, UX Lead
- Acceptance criteria: Kanban board displays correctly, drag-drop works smoothly, filters function properly, performance is acceptable with 100+ items
