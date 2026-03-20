import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import type { Task, TaskStatus } from '../../types/task';
import { TaskCard } from './TaskCard';

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onAddTask: (status: TaskStatus) => void;
  isAddingTask: boolean;
}

const statusColors: Record<TaskStatus, string> = {
  todo: '#c8c9c7',        /* Mahle gray */
  in_progress: '#41b6e3',  /* Mahle ocean blue */
  in_review: '#8a2e80',  /* Mahle violet */
  done: '#43b842',        /* Mahle electrifying green */
  blocked: '#ba0c2f',     /* Mahle red */
};

export function KanbanColumn({
  id,
  title,
  tasks,
  onTaskClick,
  onAddTask,
  isAddingTask,
}: KanbanColumnProps): JSX.Element {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="kanban-column">
      <div className="kanban-column-header">
        <div className="kanban-column-title">
          <span
            className="kanban-column-indicator"
            style={{ backgroundColor: statusColors[id] }}
          />
          <h3>{title}</h3>
          <span className="kanban-column-count">{tasks.length}</span>
        </div>
        <button
          className="kanban-column-add"
          onClick={() => onAddTask(id)}
          aria-label={`Add task to ${title}`}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={`kanban-column-content ${isOver ? 'is-over' : ''}`}
      >
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={onTaskClick} />
          ))}
        </SortableContext>

        {tasks.length === 0 && !isAddingTask && (
          <div className="kanban-column-empty">
            <p>No tasks</p>
          </div>
        )}
      </div>

      <style>{`
        .kanban-column {
          background: var(--color-background);
          border-radius: 8px;
          width: 280px;
          min-width: 280px;
          display: flex;
          flex-direction: column;
          max-height: calc(100vh - 200px);
        }

        .kanban-column-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          border-bottom: 1px solid var(--color-border);
        }

        .kanban-column-title {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .kanban-column-indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .kanban-column-title h3 {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin: 0;
        }

        .kanban-column-count {
          font-size: 12px;
          color: var(--color-text-secondary);
          background: var(--color-surface);
          padding: 2px 6px;
          border-radius: 10px;
        }

        .kanban-column-add {
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          color: var(--color-text-secondary);
          transition: background-color 0.2s, color 0.2s;
        }

        .kanban-column-add:hover {
          background: var(--color-surface);
          color: var(--color-text-primary);
        }

        .kanban-column-content {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
          min-height: 100px;
          transition: background-color 0.2s;
        }

        .kanban-column-content.is-over {
          background-color: rgba(14, 165, 233, 0.1);
          border: 2px dashed var(--color-primary);
        }

        .kanban-column-content.is-over .kanban-column-empty {
          opacity: 0.5;
        }

        .kanban-column-empty {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 100px;
          color: var(--color-text-secondary);
          font-size: 14px;
          border: 2px dashed var(--color-border);
          border-radius: 8px;
          transition: all 0.2s;
        }
      `}</style>
    </div>
  );
}
