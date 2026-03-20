import { useState } from 'react';
import type { TaskStatus, TaskPriority, CreateTaskRequest } from '../../types/task';

interface AddTaskFormProps {
  status: TaskStatus;
  phaseId: string;
  onSubmit: (task: CreateTaskRequest) => Promise<void>;
  onCancel: () => void;
}

export function AddTaskForm({
  status,
  phaseId,
  onSubmit,
  onCancel,
}: AddTaskFormProps): JSX.Element {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!title.trim()) return;

    // Validate phaseId
    if (!phaseId) {
      console.error('Cannot create task: No phase selected');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        phaseId,
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        priority,
      });
      setTitle('');
      setDescription('');
      setPriority('medium');
    } catch (error) {
      console.error('Failed to create task:', error);
      // Error will be handled by the parent component
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <form className="add-task-form" onSubmit={handleSubmit}>
      <input
        type="text"
        className="add-task-input"
        placeholder="Task title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={handleKeyDown}
        autoFocus
      />

      <textarea
        className="add-task-textarea"
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        rows={2}
      />

      <div className="add-task-priority">
        <label>Priority:</label>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>

      <div className="add-task-actions">
        <button
          type="button"
          className="add-task-btn add-task-btn-cancel"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="add-task-btn add-task-btn-submit"
          disabled={!title.trim() || isSubmitting}
        >
          {isSubmitting ? 'Adding...' : 'Add Task'}
        </button>
      </div>

      <style>{`
        .add-task-form {
          background: var(--color-surface);
          border: 1px solid var(--color-border);
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 8px;
        }

        .add-task-input {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 14px;
          background: var(--color-background);
          color: var(--color-text-primary);
          margin-bottom: 8px;
        }

        .add-task-input:focus {
          outline: none;
          border-color: var(--color-primary);
        }

        .add-task-textarea {
          width: 100%;
          padding: 8px 12px;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          font-size: 13px;
          background: var(--color-background);
          color: var(--color-text-primary);
          resize: none;
          margin-bottom: 8px;
          font-family: inherit;
        }

        .add-task-textarea:focus {
          outline: none;
          border-color: var(--color-primary);
        }

        .add-task-priority {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          font-size: 13px;
          color: var(--color-text-secondary);
        }

        .add-task-priority select {
          padding: 4px 8px;
          border: 1px solid var(--color-border);
          border-radius: 4px;
          background: var(--color-background);
          color: var(--color-text-primary);
          font-size: 13px;
        }

        .add-task-priority select:focus {
          outline: none;
          border-color: var(--color-primary);
        }

        .add-task-actions {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
        }

        .add-task-btn {
          padding: 6px 12px;
          border-radius: 4px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .add-task-btn-cancel {
          background: none;
          border: 1px solid var(--color-border);
          color: var(--color-text-secondary);
        }

        .add-task-btn-cancel:hover {
          background: var(--color-background);
        }

        .add-task-btn-submit {
          background: var(--color-primary);
          border: none;
          color: white;
        }

        .add-task-btn-submit:hover:not(:disabled) {
          background: var(--color-primary-hover);
        }

        .add-task-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </form>
  );
}
