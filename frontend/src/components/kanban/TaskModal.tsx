import { useState, useEffect } from 'react';
import type { Task, TaskStatus, TaskPriority, UpdateTaskRequest } from '../../types/task';
import { useComments } from '../../hooks/useComments';
import { CommentList, CommentForm } from '../comments';
import { ActivityFeed } from '../activity/ActivityFeed';
import { useAuth } from '../../hooks/useAuth';

interface TaskModalProps {
  task: Task | null;
  isOpen: boolean;
  phases: { id: string; name: string }[];
  onClose: () => void;
  onUpdate: (taskId: string, data: UpdateTaskRequest) => Promise<void>;
  onDelete: (taskId: string) => Promise<void>;
}

const statusOptions: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'in_review', label: 'In Review' },
  { value: 'done', label: 'Done' },
  { value: 'blocked', label: 'Blocked' },
];

const priorityOptions: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export function TaskModal({
  task,
  isOpen,
  phases,
  onClose,
  onUpdate,
  onDelete,
}: TaskModalProps): JSX.Element | null {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [phaseId, setPhaseId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'activity'>('details');

  // Comments hook
  const { comments, isLoading: isLoadingComments, addComment, deleteComment } = useComments({
    taskId: task?.id || '',
    autoFetch: activeTab === 'comments' && !!task?.id,
  });

  // Get current user
  const { user } = useAuth();

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setStatus(task.status);
      setPriority(task.priority);
      setPhaseId(task.phaseId);
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
      setEstimatedHours(task.estimatedHours?.toString() || '');
    }
  }, [task]);

  if (!isOpen || !task) return null;

  const handleSave = async (): Promise<void> => {
    setIsSaving(true);
    try {
      await onUpdate(task.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        priority,
        phaseId,
        dueDate: dueDate || undefined,
        estimatedHours: estimatedHours ? parseFloat(estimatedHours) : undefined,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (): Promise<void> => {
    if (!confirm('Are you sure you want to delete this task?')) return;

    setIsDeleting(true);
    try {
      await onDelete(task.id);
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} onKeyDown={handleKeyDown}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-header">
          <h2 id="modal-title">Task Details</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="task-title">Title</label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
            />
          </div>

          <div className="form-group">
            <label htmlFor="task-description">Description</label>
            <textarea
              id="task-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Task description"
              rows={4}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-phase">Phase</label>
              <select
                id="task-phase"
                value={phaseId}
                onChange={(e) => setPhaseId(e.target.value)}
              >
                {phases.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {phase.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-status">Status</label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                {priorityOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="task-due-date">Due Date</label>
              <input
                id="task-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="task-estimated-hours">Estimated Hours</label>
              <input
                id="task-estimated-hours"
                type="number"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="0"
                min="0"
                step="0.5"
              />
            </div>
          </div>

          <div className="task-meta">
            <p>
              <span className="meta-label">Created:</span>{' '}
              {new Date(task.createdAt).toLocaleDateString()}
            </p>
            <p>
              <span className="meta-label">Updated:</span>{' '}
              {new Date(task.updatedAt).toLocaleDateString()}
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="task-tabs">
            <button
              className={`task-tab ${activeTab === 'details' ? 'active' : ''}`}
              onClick={() => setActiveTab('details')}
            >
              Details
            </button>
            <button
              className={`task-tab ${activeTab === 'comments' ? 'active' : ''}`}
              onClick={() => setActiveTab('comments')}
            >
              Comments ({comments.length})
            </button>
            <button
              className={`task-tab ${activeTab === 'activity' ? 'active' : ''}`}
              onClick={() => setActiveTab('activity')}
            >
              Activity
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'details' && (
            <div className="task-details-content">
              {/* Existing form content would go here */}
            </div>
          )}

          {activeTab === 'comments' && (
            <div className="task-comments-content">
              <CommentList
                comments={comments}
                currentUserId={user?.id}
                onDeleteComment={deleteComment}
              />
              <CommentForm onSubmit={async (content) => {
                await addComment({ content });
              }} />
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="task-activity-content">
              <ActivityFeed entityType="task" entityId={task.id} limit={10} />
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            className="btn btn-danger"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
          <div className="modal-footer-right">
            <button className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={isSaving || !title.trim()}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        <style>{`
          .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
          }

          .modal-content {
            background: var(--color-surface);
            border-radius: 12px;
            width: 100%;
            max-width: 560px;
            max-height: 90vh;
            overflow-y: auto;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
          }

          .modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 20px 24px;
            border-bottom: 1px solid var(--color-border);
          }

          .modal-header h2 {
            font-size: 18px;
            font-weight: 600;
            color: var(--color-text-primary);
            margin: 0;
          }

          .modal-close {
            background: none;
            border: none;
            cursor: pointer;
            color: var(--color-text-secondary);
            padding: 4px;
            border-radius: 4px;
            transition: background-color 0.2s;
          }

          .modal-close:hover {
            background: var(--color-background);
          }

          .modal-body {
            padding: 24px;
          }

          .form-group {
            margin-bottom: 16px;
          }

          .form-group label {
            display: block;
            font-size: 13px;
            font-weight: 500;
            color: var(--color-text-secondary);
            margin-bottom: 6px;
          }

          .form-group input,
          .form-group textarea,
          .form-group select {
            width: 100%;
            padding: 10px 12px;
            border: 1px solid var(--color-border);
            border-radius: 6px;
            font-size: 14px;
            background: var(--color-background);
            color: var(--color-text-primary);
            font-family: inherit;
          }

          .form-group input:focus,
          .form-group textarea:focus,
          .form-group select:focus {
            outline: none;
            border-color: var(--color-primary);
          }

          .form-group textarea {
            resize: vertical;
          }

          .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
          }

          .task-meta {
            margin-top: 20px;
            padding-top: 16px;
            border-top: 1px solid var(--color-border);
            font-size: 12px;
            color: var(--color-text-secondary);
          }

          .task-meta p {
            margin: 4px 0;
          }

          .meta-label {
            font-weight: 500;
          }

          .modal-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px 24px;
            border-top: 1px solid var(--color-border);
          }

          .modal-footer-right {
            display: flex;
            gap: 12px;
          }

          .btn {
            padding: 10px 16px;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: background-color 0.2s;
            border: none;
          }

          .btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          .btn-primary {
            background: var(--color-primary);
            color: white;
          }

          .btn-primary:hover:not(:disabled) {
            background: var(--color-primary-hover);
          }

          .btn-secondary {
            background: var(--color-background);
            color: var(--color-text-primary);
            border: 1px solid var(--color-border);
          }

          .btn-secondary:hover {
            background: var(--color-surface);
          }

          .btn-danger {
            background: var(--color-error);
            color: white;
          }

          .btn-danger:hover:not(:disabled) {
            background: #dc2626;
          }
        `}</style>
      </div>
    </div>
  );
}
