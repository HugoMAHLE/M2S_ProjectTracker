import type { Comment } from '../../types/comment';

interface CommentListProps {
  comments: Comment[];
  currentUserId?: string;
  onEditComment?: (comment: Comment) => void;
  onDeleteComment?: (commentId: string) => void;
}

export function CommentList({
  comments,
  currentUserId,
  onEditComment,
  onDeleteComment,
}: CommentListProps): JSX.Element {
  if (comments.length === 0) {
    return (
      <div className="comment-list-empty">
        <p>No comments yet. Be the first to comment!</p>
      </div>
    );
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="comment-list">
      {comments.map((comment) => (
        <div key={comment.id} className="comment-item">
          <div className="comment-avatar">
            {comment.user?.avatarUrl ? (
              <img
                src={comment.user.avatarUrl}
                alt={comment.user.displayName || comment.user.userName}
                className="avatar-img"
              />
            ) : (
              <div className="avatar-placeholder">
                {comment.user?.userName?.charAt(0).toUpperCase() || '?'}
              </div>
            )}
          </div>
          <div className="comment-content">
            <div className="comment-header">
              <span className="comment-author">
                {comment.user?.displayName || comment.user?.userName || 'Unknown'}
              </span>
              <span className="comment-time">{formatDate(comment.createdAt)}</span>
              {comment.userId === currentUserId && (
                <div className="comment-actions">
                  {onEditComment && (
                    <button
                      className="comment-action-btn"
                      onClick={() => onEditComment(comment)}
                      aria-label="Edit comment"
                    >
                      Edit
                    </button>
                  )}
                  {onDeleteComment && (
                    <button
                      className="comment-action-btn delete"
                      onClick={() => onDeleteComment(comment.id)}
                      aria-label="Delete comment"
                    >
                      Delete
                    </button>
                  )}
                </div>
              )}
            </div>
            <p className="comment-text">{comment.content}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
