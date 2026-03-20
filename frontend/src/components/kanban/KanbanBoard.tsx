import { useState, useMemo, useRef, useEffect } from 'react';
import type { Task, TaskStatus, TaskPriority, CreateTaskRequest, UpdateTaskRequest } from '../../types/task';
import { KanbanColumn } from './KanbanColumn';
import { TaskModal } from './TaskModal';
import { AddTaskForm } from './AddTaskForm';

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

const priorityColors: Record<TaskPriority, string> = {
  low: '#43b842',
  medium: '#f3d062',
  high: '#f97316',
  urgent: '#ba0c2f',
};

const priorityLabels: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
};

interface DragState {
  taskId: string;
  offsetX: number;
  offsetY: number;
}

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
  const [selectedPhaseId, setSelectedPhaseId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [draggingTask, setDraggingTask] = useState<Task | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const dragRef = useRef<HTMLDivElement>(null);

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

  // Get current phase ID for each status column (for drop detection)
  const columnRefs = useRef<Map<TaskStatus, HTMLDivElement | null>>(new Map());

  const handleDragStart = (taskId: string, clientX: number, clientY: number): void => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const taskElement = document.getElementById(`task-${taskId}`);
    if (!taskElement) return;

    const rect = taskElement.getBoundingClientRect();
    
    setDragState({
      taskId,
      offsetX: clientX - rect.left,
      offsetY: clientY - rect.top,
    });
    setDraggingTask(task);
    setMousePos({ x: clientX, y: clientY });
  };

  const handleDragMove = (clientX: number, clientY: number): void => {
    if (!dragState) return;
    setMousePos({ x: clientX, y: clientY });
  };

  const handleDragEnd = async (clientX: number, clientY: number): Promise<void> => {
    if (!dragState || !draggingTask) {
      setDragState(null);
      setDraggingTask(null);
      return;
    }

    // Find which column we're over
    let newStatus: TaskStatus | null = null;
    
    for (const [status, element] of columnRefs.current.entries()) {
      if (!element) continue;
      const rect = element.getBoundingClientRect();
      
      // Check if the drop point is within this column
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        newStatus = status;
        break;
      }
    }

    // If we found a valid status and it's different from current
    if (newStatus && newStatus !== draggingTask.status) {
      try {
        await onUpdateTask(draggingTask.id, { status: newStatus });
      } catch (error) {
        console.error('Failed to update task status:', error);
      }
    }

    setDragState(null);
    setDraggingTask(null);
  };

  // Global pointer event handlers
  useEffect(() => {
    if (!dragState) return;

    const onPointerMove = (e: PointerEvent): void => {
      handleDragMove(e.clientX, e.clientY);
    };

    const onPointerUp = (e: PointerEvent): void => {
      handleDragEnd(e.clientX, e.clientY);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [dragState, draggingTask]);

  const handleTaskClick = (task: Task): void => {
    // Don't open modal if we're dragging
    if (dragState) return;
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleTaskPointerDown = (taskId: string, e: React.PointerEvent): void => {
    // Start drag on pointer down
    handleDragStart(taskId, e.clientX, e.clientY);
    // Prevent default to avoid text selection
    e.preventDefault();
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

  // Calculate drag card position
  const dragCardX = dragState ? mousePos.x - dragState.offsetX : 0;
  const dragCardY = dragState ? mousePos.y - dragState.offsetY : 0;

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

      <div className="kanban-board-columns">
        {STATUS_ORDER.map((status) => (
          <KanbanColumn
            key={status}
            id={status}
            title={STATUS_LABELS[status]}
            tasks={tasksByStatus[status]}
            onTaskClick={handleTaskClick}
            onAddTask={() => handleAddTask(currentPhaseId, status)}
            isAddingTask={addingTaskStatus?.phaseId === currentPhaseId && addingTaskStatus?.status === status}
            onPointerDown={handleTaskPointerDown}
            draggingTaskId={dragState?.taskId}
            columnRef={(el) => { columnRefs.current.set(status, el); }}
          />
        ))}
      </div>

      {/* Simple drag card - follows mouse directly */}
      {draggingTask && dragState && (
        <div
          ref={dragRef}
          className="drag-card"
          style={{
            left: dragCardX,
            top: dragCardY,
          }}
        >
          <div className="task-card-header">
            <h4 className="task-card-title">{draggingTask.title}</h4>
            <span
              className="task-card-priority"
              style={{ backgroundColor: priorityColors[draggingTask.priority] }}
            >
              {priorityLabels[draggingTask.priority]}
            </span>
          </div>
          {draggingTask.description && (
            <p className="task-card-description">
              {draggingTask.description.length > 80
                ? `${draggingTask.description.substring(0, 80)}...`
                : draggingTask.description}
            </p>
          )}
          <div className="task-card-footer">
            {draggingTask.dueDate && (
              <span className="task-card-due">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                {new Date(draggingTask.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </span>
            )}
            {draggingTask.estimatedHours && (
              <span className="task-card-hours">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                {draggingTask.estimatedHours}h
              </span>
            )}
          </div>
        </div>
      )}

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

        /* Simple drag card - no physics, just follows mouse */
        .drag-card {
          position: fixed;
          z-index: 9999;
          pointer-events: none;
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 12px;
          width: 256px;
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2);
        }

        .drag-card .task-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 8px;
          margin-bottom: 8px;
        }

        .drag-card .task-card-title {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-text-primary);
          margin: 0;
          flex: 1;
        }

        .drag-card .task-card-priority {
          font-size: 10px;
          font-weight: 600;
          color: white;
          padding: 2px 6px;
          border-radius: 4px;
          text-transform: uppercase;
          flex-shrink: 0;
        }

        .drag-card .task-card-description {
          font-size: 12px;
          color: var(--color-text-secondary);
          margin: 0 0 8px 0;
          line-height: 1.4;
        }

        .drag-card .task-card-footer {
          display: flex;
          gap: 12px;
          font-size: 12px;
          color: var(--color-text-secondary);
        }

        .drag-card .task-card-due,
        .drag-card .task-card-hours {
          display: flex;
          align-items: center;
          gap: 4px;
        }
      `}</style>
    </div>
  );
}
