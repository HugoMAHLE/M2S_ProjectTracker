import { useState, type FormEvent } from 'react';

interface CommentFormProps {
  onSubmit: (content: string) => Promise<void>;
  isSubmitting?: boolean;
  placeholder?: string;
  initialContent?: string;
  onCancel?: () => void;
  isEditing?: boolean;
}

export function CommentForm({
  onSubmit,
  isSubmitting = false,
  placeholder = 'Write a comment...',
  initialContent = '',
  onCancel,
  isEditing = false,
}: CommentFormProps): JSX.Element {
  const [content, setContent] = useState(initialContent);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!content.trim() || isSubmitting) return;

    await onSubmit(content.trim());
    setContent('');
  };

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form className="comment-form" onSubmit={handleSubmit}>
      <div className="comment-input-wrapper">
        <textarea
          className="comment-textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={3}
          disabled={isSubmitting}
        />
      </div>
      <div className="comment-form-actions">
        {onCancel && (
          <button
            type="button"
            className="comment-btn cancel"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="comment-btn submit"
          disabled={!content.trim() || isSubmitting}
        >
          {isSubmitting ? 'Sending...' : isEditing ? 'Update' : 'Comment'}
        </button>
      </div>
    </form>
  );
}
