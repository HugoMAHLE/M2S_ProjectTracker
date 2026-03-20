import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task, TaskPriority } from '../../types/task';

interface TaskCardProps {
  task: Task;
  onClick: (task: Task) => void;
  onPointerDown?: (taskId: string, e: React.PointerEvent) => void;
  isDragging?: boolean;
}

const priorityColors: Record<TaskPriority, string> = {
  low: '#b7ce81',      /* Mahle olive */
  medium: '#f3d062',   /* Mahle yellow */
  high: '#f97316',     /* Orange (closest to Mahle) */
  urgent: '#ba0c2f',  /* Mahle red */
};

const priorityLabels: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

export function TaskCard({ task, onClick, onPointerDown, isDragging: externalIsDragging }: TaskCardProps): JSX.Element {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({ id: task.id });

  const isDragging = externalIsDragging ?? sortableIsDragging;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: isDragging ? 'none' : transition,
    opacity: isDragging ? 0.25 : 1,
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  return (
    <div
      id={`task-${task.id}`}
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`task-card ${isDragging ? 'is-dragging' : ''}`}
      onClick={() => onClick(task)}
      onPointerDown={(e) => {
        if (onPointerDown) {
          onPointerDown(task.id, e);
        }
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onClick(task);
        }
      }}
    >
      <div className="task-card-header">
        <h4 className="task-card-title">{task.title}</h4>
        <span
          className="task-card-priority"
          style={{ backgroundColor: priorityColors[task.priority] }}
        >
          {priorityLabels[task.priority]}
        </span>
      </div>

      {task.description && (
        <p className="task-card-description">
          {task.description.length > 80
            ? `${task.description.substring(0, 80)}...`
            : task.description}
        </p>
      )}

      <div className="task-card-footer">
        {task.dueDate && (
          <span className={`task-card-due ${isOverdue ? 'overdue' : ''}`}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            {formatDate(task.dueDate)}
          </span>
        )}

        {task.estimatedHours && (
          <span className="task-card-hours">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {task.estimatedHours}h
          </span>
        )}
      </div>

      <style>{`
        .task-card {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 8px;
          cursor: grab;
          transition: box-shadow 0.2s ease, border-color 0.2s ease;
        }

        .task-card:hover {
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .task-card:active {
          cursor: grabbing;
        }

        .task-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 8px;
        }

        .task-card-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-text-primary);
          margin: 0;
          flex: 1;
        }

        .task-card-priority {
          font-size: 10px;
          font-weight: 600;
          color: white;
          padding: 2px 6px;
          border-radius: 4px;
          text-transform: uppercase;
          flex-shrink: 0;
        }

        .task-card-description {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin: 0 0 8px 0;
          line-height: 1.4;
        }

        .task-card-footer {
          display: flex;
          gap: 12px;
          font-size: 12px;
          color: var(--color-text-secondary);
        }

        .task-card-due,
        .task-card-hours {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .task-card-due.overdue {
          color: var(--color-error);
        }
      `}</style>
    </div>
  );
}
