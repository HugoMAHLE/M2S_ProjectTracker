import React from 'react';
import type { DashboardTask } from '../../services/dashboardService';
import './DashboardWidgets.css';

interface MyTasksWidgetProps {
  tasks: DashboardTask[];
}

const statusColors: Record<string, string> = {
  todo: '#6b7280',
  in_progress: '#f59e0b',
  in_review: '#3b82f6',
  done: '#10b981',
  blocked: '#ef4444',
};

const priorityColors: Record<string, string> = {
  low: '#6b7280',
  medium: '#3b82f6',
  high: '#f59e0b',
  urgent: '#ef4444',
};

export const MyTasksWidget: React.FC<MyTasksWidgetProps> = ({ tasks }) => {
  const getStatusLabel = (status: string): string => {
    return status.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const getPriorityLabel = (priority: string): string => {
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  if (tasks.length === 0) {
    return (
      <div className="dashboard-widget">
        <div className="dashboard-widget-header">
          <h3>My Tasks</h3>
        </div>
        <div className="dashboard-widget-content empty">
          <p>No tasks assigned to you</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-widget">
      <div className="dashboard-widget-header">
        <h3>My Tasks</h3>
        <span className="task-count">{tasks.length}</span>
      </div>
      <div className="dashboard-widget-content">
        <div className="task-list">
          {tasks.slice(0, 10).map((task) => (
            <div key={task.id} className="task-item">
              <div className="task-info">
                <span className="task-title">{task.title}</span>
                <div className="task-meta">
                  <span
                    className="task-status"
                    style={{ backgroundColor: `${statusColors[task.status]}20`, color: statusColors[task.status] }}
                  >
                    {getStatusLabel(task.status)}
                  </span>
                  <span
                    className="task-priority"
                    style={{ backgroundColor: `${priorityColors[task.priority]}20`, color: priorityColors[task.priority] }}
                  >
                    {getPriorityLabel(task.priority)}
                  </span>
                </div>
              </div>
              {task.dueDate && (
                <span className="task-due-date">
                  Due: {new Date(task.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
