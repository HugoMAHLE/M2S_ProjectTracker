# 6. Collaboration Features

## 2. Phase description
Comment system with threaded discussions, @mentions, timestamps, and time logging per task/activity.

## 3. Phase activities
- [ ] Threaded comments on tasks/activities  
  Create comment model and API endpoints, implement nested/threaded comment structure, add comment CRUD operations, implement comment pagination and sorting (newest/oldest), add rich text support for comments.
- [ ] @mention functionality with notifications  
  Implement @mention parsing in comment text, create user search/autocomplete dropdown, trigger notification when user is mentioned, link mention to user profile, handle mention in email notifications.
- [ ] Time logging per task/activity  
  Create time log model with start_time, end_time, duration, description, create time log entry form with timer functionality, implement manual time entry, add time log editing and deletion.
- [ ] Automatic hour accumulation  
  Calculate total hours from time logs on task/activity, aggregate hours at project and phase levels, display accumulated hours in UI, implement hourly rate calculation for cost tracking.
- [ ] Comment history and change tracking  
  Track comment edits with version history, implement soft delete with recovery, log all changes to activity feed, create audit trail for compliance.

## 4. Phase deliverables
- Threaded comment system on tasks and activities
- @mention functionality with notifications
- Time logging with timer and manual entry
- Automatic hour accumulation and display
- Comment history and change tracking

## 5. Phase timeline
- Start: 2026-05-26
- End: 2026-06-09
- Duration: 2 weeks
- Milestones:
  - Threaded comments implemented — 2026-05-29
  - @mentions with notifications — 2026-06-02
  - Time logging system — 2026-06-05
  - Hour accumulation and history — 2026-06-09

## 6. Phase dependencies
- Phase 3: Core Data Model (must have tasks and activities)
- Phase 8: Notifications System (for @mention notifications)

## 7. Phase risks
- Performance with many comments — Mitigation: Implement pagination, lazy loading
- Time log conflicts — Mitigation: Implement overlap detection, show warnings
- Mention parsing complexity — Mitigation: Use regex with boundary checks, test edge cases

## 8. Phase assumptions
- Users can view tasks/activities they have access to
- Notification system will be available for @mentions
- Time zones are handled consistently

## 9. Phase resources
- People/Roles: Full-stack developers, Backend developers
- Tools/Tech: PostgreSQL, React
- Environments: Development, staging
- Budget/Hours: 80 developer hours estimated

## 10. Phase approvals
- Approver(s): Product Owner, Tech Lead
- Acceptance criteria: Comments work correctly with threading, @mentions trigger notifications, time logging is accurate, history tracking is complete
