/**
 * Comment Types
 */
export interface Comment {
  id: string;
  taskId: string;
  userId: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  user?: CommentUser;
}

export interface CommentUser {
  id: string;
  userName: string;
  displayName: string | null;
  avatarUrl: string | null;
}

export interface CreateCommentRequest {
  content: string;
}

export interface UpdateCommentRequest {
  content: string;
}
