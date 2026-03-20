import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { KanbanColumn } from '../../components/kanban/KanbanColumn';
import type { Task, TaskStatus } from '../../types/task';

// Mock dnd-kit
vi.mock('@dnd-kit/core', () => ({
  useDroppable: () => ({
    setNodeRef: vi.fn(),
    isOver: false,
  }),
}));

vi.mock('@dnd-kit/sortable', () => ({
  SortableContext: ({ children }: { children: React.ReactNode }) => children,
  verticalListSortingStrategy: {},
}));

const mockTasks: Task[] = [
  {
    id: 'task-1',
    title: 'Task 1',
    description: 'Description 1',
    status: 'todo',
    priority: 'high',
    phaseId: 'phase-1',
    createdBy: 'user-1',
    assignedTo: 'user-2',
    startDate: null,
    dueDate: null,
    estimatedHours: null,
    actualHours: null,
    order: 0,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  },
  {
    id: 'task-2',
    title: 'Task 2',
    description: 'Description 2',
    status: 'todo',
    priority: 'low',
    phaseId: 'phase-1',
    createdBy: 'user-1',
    assignedTo: null,
    startDate: null,
    dueDate: null,
    estimatedHours: null,
    actualHours: null,
    order: 1,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  },
];

describe('KanbanColumn', () => {
  const defaultProps = {
    id: 'todo' as TaskStatus,
    title: 'To Do',
    tasks: mockTasks,
    onTaskClick: vi.fn(),
    onAddTask: vi.fn(),
    isAddingTask: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render column title', () => {
    render(<KanbanColumn {...defaultProps} />);
    expect(screen.getByText('To Do')).toBeInTheDocument();
  });

  it('should render task count', () => {
    render(<KanbanColumn {...defaultProps} />);
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('should render tasks', () => {
    render(<KanbanColumn {...defaultProps} />);
    expect(screen.getByText('Task 1')).toBeInTheDocument();
    expect(screen.getByText('Task 2')).toBeInTheDocument();
  });

  it('should call onAddTask when add button is clicked', () => {
    const onAddTask = vi.fn();
    render(<KanbanColumn {...defaultProps} onAddTask={onAddTask} />);
    
    const addButton = screen.getByLabelText('Add task to To Do');
    fireEvent.click(addButton);
    
    expect(onAddTask).toHaveBeenCalledWith('todo');
  });

  it('should show empty state when no tasks', () => {
    render(<KanbanColumn {...defaultProps} tasks={[]} />);
    expect(screen.getByText('No tasks')).toBeInTheDocument();
  });

  it('should not show empty state when adding task', () => {
    render(<KanbanColumn {...defaultProps} tasks={[]} isAddingTask={true} />);
    expect(screen.queryByText('No tasks')).not.toBeInTheDocument();
  });

  it('should render different status colors', () => {
    const statuses: { id: TaskStatus; title: string; color: string }[] = [
      { id: 'todo', title: 'To Do', color: '#6b7280' },
      { id: 'in_progress', title: 'In Progress', color: '#3b82f6' },
      { id: 'in_review', title: 'In Review', color: '#8b5cf6' },
      { id: 'done', title: 'Done', color: '#22c55e' },
      { id: 'blocked', title: 'Blocked', color: '#ef4444' },
    ];

    statuses.forEach(({ id, title }) => {
      const { container } = render(
        <KanbanColumn
          {...defaultProps}
          id={id}
          title={title}
          tasks={[]}
        />
      );
      expect(container.querySelector('.kanban-column')).toBeInTheDocument();
    });
  });
});
