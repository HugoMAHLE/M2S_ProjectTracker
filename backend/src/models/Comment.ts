/**
 * Comment Entity Interface
 */
export interface Comment {
  id: string;
  taskId: string;
  userId: string | null;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Comment Response DTO
 */
export interface CommentResponse {
  id: string;
  taskId: string;
  userId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    userName: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
}

/**
 * Create Comment Request
 */
export interface CreateCommentRequest {
  content: string;
}

/**
 * Update Comment Request
 */
export interface UpdateCommentRequest {
  content: string;
}

/**
 * Comment with User Info (full type for queries)
 */
export interface CommentWithUser extends Comment {
  userName: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}
