import { useState, useMemo } from 'react';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import type { Task, TaskStatus, TaskPriority, CreateTaskRequest, UpdateTaskRequest } from '../../types/task';
import { KanbanColumn } from './KanbanColumn';
import { TaskModal } from './TaskModal';
import { AddTaskForm } from './AddTaskForm';
import { TaskCard } from './TaskCard';

const priorityColors: Record<TaskPriority, string> = {
  low: '#b7ce81',      /* Mahle olive */
  medium: '#f3d062',   /* Mahle yellow */
  high: '#f97316',     /* Orange */
  urgent: '#ba0c2f',  /* Mahle red */
};

const priorityLabels: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

// Drag overlay card (simplified version without sortable hooks)
function DragOverlayCard({ task }: { task: Task }) {
  return (
    <div className="task-card-drag-overlay">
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
      <style>{`
        @keyframes dragWeight {
          0% { transform: scale(1); }
          50% { transform: scale(1.02) translateY(2px); }
          100% { transform: scale(1); }
        }
        .task-card-drag-overlay {
          background: var(--color-surface);
          border: 2px solid var(--mahle-blue);
          border-radius: 8px;
          padding: 12px;
          width: 260px;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.25);
          cursor: grabbing;
          animation: dragWeight 0.3s ease-in-out;
          transform-origin: center bottom;
        }
        .task-card-drag-overlay .task-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 8px;
        }
        .task-card-drag-overlay .task-card-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin: 0;
          flex: 1;
        }
        .task-card-drag-overlay .task-card-priority {
          font-size: 10px;
          font-weight: 600;
          color: white;
          padding: 2px 6px;
          border-radius: 4px;
          text-transform: uppercase;
        }
        .task-card-drag-overlay .task-card-description {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin: 0;
          line-height: 1.4;
        }
      `}</style>
    </div>
  );
}

interface KanbanBoardProps {
  tasks: Task[];
  phases: { id: string; name: string }[];
  onUpdateTask: (taskId: string, data: UpdateTaskRequest) => Promise<void>;
  onCreateTask: (data: CreateTaskRequest) => Promise<Task>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

const STATUS_ORDER: TaskStatus[] = [
  'todo',
  'in_progress',
  'in_review',
  'done',
  'blocked',
];

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
  blocked: 'Blocked',
};

export function KanbanBoard({
  tasks,
  phases,
  onUpdateTask,
  onCreateTask,
  onDeleteTask,
}: KanbanBoardProps): JSX.Element {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [addingTaskStatus, setAddingTaskStatus] = useState<{ phaseId: string; status: TaskStatus } | null>(null);
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Get the currently selected phase or the first phase
  const currentPhaseId = selectedPhaseId || phases[0]?.id || '';

  // Filter tasks by the current phase
  const tasksForPhase = useMemo(() => {
    if (!currentPhaseId) return [];
    return tasks.filter((task) => task.phaseId === currentPhaseId);
  }, [tasks, currentPhaseId]);

  // Group tasks by status for the current phase
  const tasksByStatus = useMemo(() => {
    const grouped: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
      blocked: [],
    };

    tasksForPhase.forEach((task) => {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    });

    // Sort by order within each status
    Object.keys(grouped).forEach((status) => {
      grouped[status as TaskStatus].sort((a, b) => a.order - b.order);
    });

    return grouped;
  }, [tasksForPhase]);

  const handleDragStart = (event: DragStartEvent): void => {
    const taskId = event.active.id as string;
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      setActiveDragTask(task);
    }
  };

  const handleDragOver = (_event: DragOverEvent): void => {
    // Visual feedback is handled by DragOverlay
  };

  const handleDragEnd = async (event: DragEndEvent): Promise<void> => {
    const { active, over } = event;
    setActiveDragTask(null);

    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    // Check if dropped on a status column
    const newStatus = STATUS_ORDER.includes(overId as TaskStatus) ? overId as TaskStatus : null;

    if (!newStatus) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    // Only update if status changed
    if (task.status !== newStatus) {
      try {
        await onUpdateTask(taskId, { status: newStatus });
      } catch (error) {
        console.error('Failed to update task status:', error);
      }
    }
  };

  const handleTaskClick = (task: Task): void => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleModalClose = (): void => {
    setIsModalOpen(false);
    setSelectedTask(null);
  };

  const handleAddTask = (phaseId: string, status: TaskStatus): void => {
    if (!phaseId) {
      console.warn('Cannot add task: No phase selected');
      return;
    }
    setAddingTaskStatus({ phaseId, status });
  };

  const handleCreateTask = async (data: CreateTaskRequest): Promise<void> => {
    await onCreateTask(data);
    setAddingTaskStatus(null);
  };

  const handleCancelAddTask = (): void => {
    setAddingTaskStatus(null);
  };

  // Show message if no phases exist
  if (phases.length === 0) {
    return (
      <div className="kanban-board-empty">
        <p>No phases available in this project.</p>
        <p>Please create a phase first before adding tasks.</p>
        <style>{`
          .kanban-board-empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 200px;
            color: var(--color-text-secondary);
            text-align: center;
          }
          .kanban-board-empty p {
            margin: 4px 0;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="kanban-board">
      {/* Phase selector */}
      <div className="kanban-phase-selector">
        <label>Phase:</label>
        <select
          value={currentPhaseId}
          onChange={(e) => setSelectedPhaseId(e.target.value)}
        >
          {phases.map((phase) => (
            <option key={phase.id} value={phase.id}>
              {phase.name}
            </option>
          ))}
        </select>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        autoScroll={false}
      >
        <div className="kanban-board-columns">
          {STATUS_ORDER.map((status) => (
            <div key={status} className="kanban-board-column-wrapper">
              <KanbanColumn
                id={status}
                title={STATUS_LABELS[status]}
                tasks={tasksByStatus[status]}
                onTaskClick={handleTaskClick}
                onAddTask={() => handleAddTask(currentPhaseId, status)}
                isAddingTask={addingTaskStatus?.phaseId === currentPhaseId && addingTaskStatus?.status === status}
              />

              {addingTaskStatus?.phaseId === currentPhaseId && addingTaskStatus?.status === status && (
                <AddTaskForm
                  status={status}
                  phaseId={currentPhaseId}
                  onSubmit={handleCreateTask}
                  onCancel={handleCancelAddTask}
                />
              )}
            </div>
          ))}
        </div>

        <DragOverlay>
          {activeDragTask ? (
            <DragOverlayCard task={activeDragTask} />
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskModal
        task={selectedTask}
        isOpen={isModalOpen}
        phases={phases}
        onClose={handleModalClose}
        onUpdate={onUpdateTask}
        onDelete={onDeleteTask}
      />

      <style>{`
        .kanban-board {
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 16px;
        }

        .kanban-phase-selector {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          margin-bottom: 16px;
        }

        .kanban-phase-selector label {
          font-weight: 500;
          color: var(--color-text-primary);
        }

        .kanban-phase-selector select {
          padding: 8px 12px;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          background: var(--color-background);
          color: var(--color-text-primary);
          font-size: 14px;
          min-width: 200px;
          cursor: pointer;
        }

        .kanban-phase-selector select:focus {
          outline: none;
          border-color: var(--color-primary);
        }

        .kanban-board-columns {
          display: flex;
          gap: 16px;
          flex: 1;
          overflow-x: auto;
          min-width: max-content;
        }

        .kanban-board-column-wrapper {
          display: flex;
          flex-direction: column;
          min-width: 280px;
        }
      `}</style>
    </div>
  );
}
