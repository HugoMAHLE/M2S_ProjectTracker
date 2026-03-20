# 8. Notifications System

## 2. Phase description
Complete notification system with in-app real-time (Socket.io), email (Nodemailer), and scheduled reminders via pg-boss.

## 3. Phase activities
- [ ] In-app notifications with bell icon and counter  
  Create notification model and database table, implement notification bell icon in header with unread count, create notification dropdown with list view, implement mark as read functionality, add notification filtering and search.
- [ ] Real-time delivery via Socket.io  
  Setup Socket.io server integration, create WebSocket events for notifications, implement authentication for WebSocket connections, handle reconnection and offline scenarios.
- [ ] Email notifications on assignment  
  Integrate Nodemailer for sending emails, create email templates for task/activity assignment, implement email queue for reliability, handle email preferences per user.
- [ ] Scheduled reminders (3 days, 1 day, day-of, overdue)  
  Setup pg-boss for job scheduling, create reminder jobs at appropriate intervals, implement due date change handling, add overdue detection and notification.
- [ ] Weekly summary job  
  Create weekly digest job, compile user's weekly task summary, implement email template for digest, add user opt-in/opt-out for summaries.
- [ ] Notification preferences screen  
  Create user preferences page, allow toggling notification types (in-app, email, push), implement quiet hours setting, save preferences to database.

## 4. Phase deliverables
- Complete in-app notification system with real-time delivery
- Email notification integration
- Scheduled reminder system (3 days, 1 day, day-of, overdue)
- Weekly summary digest
- User notification preferences screen

## 5. Phase timeline
- Start: 2026-06-23
- End: 2026-07-07
- Duration: 2 weeks
- Milestones:
  - In-app notifications with bell icon — 2026-06-26
  - Socket.io real-time delivery — 2026-06-29
  - Email notifications setup — 2026-07-02
  - Scheduled reminders working — 2026-07-05
  - Notification preferences complete — 2026-07-07

## 6. Phase dependencies
- Phase 2: Authentication Authorization (must have user system)
- Phase 3: Core Data Model (must have task/activity assignments)

## 7. Phase risks
- Email delivery issues — Mitigation: Use reliable email service (SendGrid, AWS SES), implement retry logic
- Socket.io scalability — Mitigation: Use Redis adapter for multiple instances, implement proper cleanup
- Job scheduling reliability — Mitigation: Use pg-boss with proper error handling, implement monitoring

## 8. Phase assumptions
- SMTP server or email service is available
- WebSocket connections are allowed in production
- Background job processing is properly configured

## 9. Phase resources
- People/Roles: Backend developers, DevOps engineer
- Tools/Tech: Socket.io, Nodemailer, pg-boss, Redis
- Environments: Development, staging, production
- Budget/Hours: 80 developer hours estimated

## 10. Phase approvals
- Approver(s): Tech Lead, Product Owner
- Acceptance criteria: Notifications arrive in real-time, email delivery works reliably, scheduled reminders trigger correctly, users can manage preferences
