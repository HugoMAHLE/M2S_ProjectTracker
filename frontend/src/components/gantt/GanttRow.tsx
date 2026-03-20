/**
 * GanttRow Component
 * Individual row for each task with duration bar
 */

import type { GanttTask } from '../../services/projectService';
import { GanttBar } from './GanttBar';

interface GanttRowProps {
  task: GanttTask;
  startPosition: number;
  width: number;
  onClick?: () => void;
}

export function GanttRow({ task, startPosition, width, onClick }: GanttRowProps) {
  const getStatusColor = () => {
    switch (task.status) {
      case 'done':
        return '#22c55e';
      case 'in_progress':
        return '#3b82f6';
      case 'in_review':
        return '#f59e0b';
      case 'blocked':
        return '#ef4444';
      case 'todo':
      default:
        return '#9ca3af';
    }
  };

  const getPriorityColor = () => {
    switch (task.priority) {
      case 'urgent':
        return '#ef4444';
      case 'high':
        return '#f97316';
      case 'medium':
        return '#eab308';
      case 'low':
        return '#22c55e';
      default:
        return '#9ca3af';
    }
  };

  if (width === 0) {
    return <div className="gantt-row gantt-row-empty" />;
  }

  return (
    <div className="gantt-row" onClick={onClick}>
      <GanttBar
        startPosition={startPosition}
        width={width}
        progress={task.progress}
        status={task.status}
        statusColor={getStatusColor()}
        priorityColor={getPriorityColor()}
        title={task.title}
        estimatedHours={task.estimatedHours}
        actualHours={task.actualHours}
      />
    </div>
  );
}
