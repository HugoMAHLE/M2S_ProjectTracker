import { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type { Task, TaskPriority, CreateTaskRequest, UpdateTaskRequest } from '../../types/task';
import type { Phase } from '../../types/phase';
import { taskService } from '../../services/taskService';
import { phaseService } from '../../services/phaseService';
import { projectService } from '../../services/projectService';
import { KanbanBoard } from '../../components/kanban/KanbanBoard';

export default function KanbanBoardPage(): JSX.Element {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [projectName, setProjectName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>(
    (searchParams.get('priority') as TaskPriority) || ''
  );
  const [assigneeFilter, setAssigneeFilter] = useState(searchParams.get('assignee') || '');
  const [dueDateFilter, setDueDateFilter] = useState(searchParams.get('dueDate') || '');

  // Fetch project, phases, and tasks
  useEffect(() => {
    if (!projectId) return;

    const fetchData = async (): Promise<void> => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch project details
        const project = await projectService.getById(projectId);
        setProjectName(project.name);

        // Fetch phases
        const phasesResponse = await phaseService.getAll({ projectId, limit: 100 });
        setPhases(phasesResponse.data);

        // Fetch tasks for all phases
        const allTasks = await taskService.getTasksByProject(projectId);
        setTasks(allTasks);
      } catch (err) {
        console.error('Failed to fetch data:', err);
        setError('Failed to load project data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [projectId]);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!task.title.toLowerCase().includes(query) &&
            !(task.description?.toLowerCase().includes(query))) {
          return false;
        }
      }

      // Priority filter
      if (priorityFilter && task.priority !== priorityFilter) {
        return false;
      }

      // Assignee filter
      if (assigneeFilter && task.assignedTo !== assigneeFilter) {
        return false;
      }

      // Due date filter
      if (dueDateFilter) {
        const taskDueDate = task.dueDate ? new Date(task.dueDate) : null;
        const filterDate = new Date(dueDateFilter);

        if (!taskDueDate) return false;

        // Show tasks due on or before the filter date
        if (taskDueDate > filterDate) return false;
      }

      return true;
    });
  }, [tasks, searchQuery, priorityFilter, assigneeFilter, dueDateFilter]);

  // Update URL params when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (priorityFilter) params.set('priority', priorityFilter);
    if (assigneeFilter) params.set('assignee', assigneeFilter);
    if (dueDateFilter) params.set('dueDate', dueDateFilter);
    setSearchParams(params, { replace: true });
  }, [searchQuery, priorityFilter, assigneeFilter, dueDateFilter, setSearchParams]);

  // Handle task update
  const handleUpdateTask = async (taskId: string, data: UpdateTaskRequest): Promise<void> => {
    const updatedTask = await taskService.update(taskId, data);
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? updatedTask : t))
    );
  };

  // Handle task create
  const handleCreateTask = async (data: CreateTaskRequest): Promise<Task> => {
    const newTask = await taskService.create(data);
    setTasks((prev) => [...prev, newTask]);
    return newTask;
  };

  // Handle task delete
  const handleDeleteTask = async (taskId: string): Promise<void> => {
    await taskService.delete(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  // Clear all filters
  const clearFilters = (): void => {
    setSearchQuery('');
    setPriorityFilter('');
    setAssigneeFilter('');
    setDueDateFilter('');
  };

  // Get unique assignees from tasks
  const assignees = useMemo(() => {
    const uniqueAssignees = new Set<string>();
    tasks.forEach((task) => {
      if (task.assignedTo) {
        uniqueAssignees.add(task.assignedTo);
      }
    });
    return Array.from(uniqueAssignees);
  }, [tasks]);

  const hasActiveFilters = searchQuery || priorityFilter || assigneeFilter || dueDateFilter;

  if (isLoading) {
    return (
      <div className="kanban-page-loading">
        <div className="spinner" />
        <p>Loading project...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="kanban-page-error">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="kanban-page">
      <div className="kanban-page-header">
        <div className="kanban-page-title">
          <h1>{projectName}</h1>
          <span className="task-count">{filteredTasks.length} tasks</span>
        </div>

        <div className="kanban-filters">
          <div className="search-box">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | '')}
            className="filter-select"
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="filter-select"
          >
            <option value="">All Assignees</option>
            {assignees.map((assignee) => (
              <option key={assignee} value={assignee}>
                {assignee}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dueDateFilter}
            onChange={(e) => setDueDateFilter(e.target.value)}
            className="filter-date"
            placeholder="Due before"
          />

          {hasActiveFilters && (
            <button className="clear-filters-btn" onClick={clearFilters}>
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <KanbanBoard
        tasks={filteredTasks}
        phases={phases}
        onUpdateTask={handleUpdateTask}
        onCreateTask={handleCreateTask}
        onDeleteTask={handleDeleteTask}
      />

      <style>{`
        .kanban-page {
          display: flex;
          flex-direction: column;
          height: 100vh;
          background: var(--color-background);
        }

        .kanban-page-loading,
        .kanban-page-error {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          gap: 16px;
          color: var(--color-text-secondary);
        }

        .spinner {
          width: 32px;
          height: 32px;
          border: 3px solid var(--color-border);
          border-top-color: var(--color-primary);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .kanban-page-header {
          padding: 16px 24px;
          border-bottom: 1px solid var(--color-border);
          background: var(--color-surface);
        }

        .kanban-page-title {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
        }

        .kanban-page-title h1 {
          font-size: 24px;
          font-weight: 600;
          color: var(--color-text-primary);
          margin: 0;
        }

        .task-count {
          font-size: 14px;
          color: var(--color-text-secondary);
          background: var(--color-background);
          padding: 4px 10px;
          border-radius: 12px;
        }

        .kanban-filters {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--color-background);
          border: 1px solid var(--color-border);
          border-radius: 6px;
          padding: 8px 12px;
          flex: 1;
          min-width: 200px;
          max-width: 320px;
        }

        .search-box svg {
          color: var(--color-text-secondary);
          flex-shrink: 0;
        }

        .search-box input {
          border: none;
          background: none;
          outline: none;
          font-size: 14px;
          color: var(--color-text-primary);
          width: 100%;
        }

        .search-box input::placeholder {
          color: var(--color-text-secondary);
        }

        .filter-select,
        .filter-date {
          padding: 8px 12px;
          border: 1px solid var(--color-border);
          border-radius: 6px;
          background: var(--color-background);
          color: var(--color-text-primary);
          font-size: 14px;
          min-width: 140px;
        }

        .filter-select:focus,
        .filter-date:focus {
          outline: none;
          border-color: var(--color-primary);
        }

        .clear-filters-btn {
          padding: 8px 12px;
          border: none;
          border-radius: 6px;
          background: var(--color-error);
          color: white;
          font-size: 14px;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .clear-filters-btn:hover {
          background: #dc2626;
        }
      `}</style>
    </div>
  );
}
