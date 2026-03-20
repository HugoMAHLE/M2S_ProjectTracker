import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TaskCard } from '../../components/kanban/TaskCard';
import type { Task } from '../../types/task';

// Mock dnd-kit
vi.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    transition: null,
    isDragging: false,
  }),
}));

const mockTask: Task = {
  id: 'task-1',
  title: 'Test Task',
  description: 'This is a test task description',
  status: 'todo',
  priority: 'high',
  phaseId: 'phase-1',
  createdBy: 'user-1',
  assignedTo: 'user-2',
  startDate: '2026-01-01',
  dueDate: '2026-12-31',
  estimatedHours: 4,
  actualHours: 2,
  order: 0,
  createdAt: '2026-01-01',
  updatedAt: '2026-01-15',
};

describe('TaskCard', () => {
  it('should render task title', () => {
    const handleClick = vi.fn();
    render(<TaskCard task={mockTask} onClick={handleClick} />);
    
    expect(screen.getByText('Test Task')).toBeInTheDocument();
  });

  it('should render task description', () => {
    const handleClick = vi.fn();
    render(<TaskCard task={mockTask} onClick={handleClick} />);
    
    expect(screen.getByText(/This is a test task description/)).toBeInTheDocument();
  });

  it('should render priority badge', () => {
    const handleClick = vi.fn();
    render(<TaskCard task={mockTask} onClick={handleClick} />);
    
    expect(screen.getByText('High')).toBeInTheDocument();
  });

  it('should render estimated hours', () => {
    const handleClick = vi.fn();
    render(<TaskCard task={mockTask} onClick={handleClick} />);
    
    expect(screen.getByText('4h')).toBeInTheDocument();
  });

  it('should call onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<TaskCard task={mockTask} onClick={handleClick} />);
    
    const card = screen.getByText('Test Task');
    card.click();
    
    expect(handleClick).toHaveBeenCalledWith(mockTask);
  });

  it('should render without description', () => {
    const taskWithoutDesc = { ...mockTask, description: null };
    const handleClick = vi.fn();
    
    render(<TaskCard task={taskWithoutDesc} onClick={handleClick} />);
    
    expect(screen.getByText('Test Task')).toBeInTheDocument();
  });

  it('should render without due date', () => {
    const taskWithoutDue = { ...mockTask, dueDate: null };
    const handleClick = vi.fn();
    
    render(<TaskCard task={taskWithoutDue} onClick={handleClick} />);
    
    expect(screen.getByText('Test Task')).toBeInTheDocument();
  });

  it('should render different priorities correctly', () => {
    const priorities: Task['priority'][] = ['low', 'medium', 'high', 'urgent'];
    const labels = ['Low', 'Medium', 'High', 'Urgent'];
    
    priorities.forEach((priority, index) => {
      const task = { ...mockTask, priority };
      const handleClick = vi.fn();
      
      const { container } = render(<TaskCard task={task} onClick={handleClick} />);
      expect(container.textContent).toContain(labels[index]);
    });
  });
});
