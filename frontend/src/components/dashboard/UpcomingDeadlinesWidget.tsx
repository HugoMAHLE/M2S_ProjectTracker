import React from 'react';
import type { DashboardTask } from '../../services/dashboardService';
import './DashboardWidgets.css';

interface UpcomingDeadlinesWidgetProps {
  tasks: DashboardTask[];
}

export const UpcomingDeadlinesWidget: React.FC<UpcomingDeadlinesWidgetProps> = ({ tasks }) => {
  const getDeadlineUrgency = (dueDate: string | null): 'urgent' | 'soon' | 'normal' => {
    if (!dueDate) return 'normal';
    
    const now = new Date();
    const due = new Date(dueDate);
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'urgent';
    if (diffDays <= 2) return 'urgent';
    if (diffDays <= 7) return 'soon';
    return 'normal';
  };

  const formatDueDate = (dueDate: string | null): string => {
    if (!dueDate) return 'No due date';
    
    const now = new Date();
    const due = new Date(dueDate);
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays <= 7) return `In ${diffDays} days`;
    return due.toLocaleDateString();
  };

  if (tasks.length === 0) {
    return (
      <div className="dashboard-widget">
        <div className="dashboard-widget-header">
          <h3>Upcoming Deadlines</h3>
        </div>
        <div className="dashboard-widget-content empty">
          <p>No upcoming deadlines</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-widget">
      <div className="dashboard-widget-header">
        <h3>Upcoming Deadlines</h3>
        <span className="task-count">{tasks.length}</span>
      </div>
      <div className="dashboard-widget-content">
        <div className="deadline-list">
          {tasks.map((task) => {
            const urgency = getDeadlineUrgency(task.dueDate);
            return (
              <div key={task.id} className={`deadline-item ${urgency}`}>
                <div className="deadline-info">
                  <span className="deadline-title">{task.title}</span>
                  <span className="deadline-date">{formatDueDate(task.dueDate)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
