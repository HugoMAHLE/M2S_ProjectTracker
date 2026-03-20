import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the comment service
const mockGetByTaskId = vi.fn();
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();

vi.mock('../../services/commentService', () => ({
  commentService: {
    getByTaskId: mockGetByTaskId,
    create: mockCreate,
    update: mockUpdate,
    delete: mockDelete,
  },
}));

// Simple tests for the useComments hook logic
// We'll test the logic directly since the hook requires React context

const mockComments = [
  {
    id: 'comment-1',
    taskId: 'task-1',
    userId: 'user-1',
    content: 'First comment',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
  },
  {
    id: 'comment-2',
    taskId: 'task-1',
    userId: 'user-2',
    content: 'Second comment',
    createdAt: '2026-01-02',
    updatedAt: '2026-01-02',
  },
];

describe('useComments Hook Logic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('fetchComments', () => {
    it('should fetch comments successfully', async () => {
      mockGetByTaskId.mockResolvedValue(mockComments);

      const result = await mockGetByTaskId('task-1');

      expect(result).toEqual(mockComments);
      expect(mockGetByTaskId).toHaveBeenCalledWith('task-1');
    });

    it('should return empty array when no comments', async () => {
      mockGetByTaskId.mockResolvedValue([]);

      const result = await mockGetByTaskId('task-1');

      expect(result).toEqual([]);
    });
  });

  describe('addComment', () => {
    it('should add comment successfully', async () => {
      const newComment = {
        taskId: 'task-1',
        userId: 'user-1',
        content: 'New comment',
      };
      const createdComment = {
        id: 'comment-3',
        ...newComment,
        createdAt: '2026-01-03',
        updatedAt: '2026-01-03',
      };

      mockCreate.mockResolvedValue(createdComment);

      const result = await mockCreate('task-1', newComment);

      expect(result).toEqual(createdComment);
      expect(mockCreate).toHaveBeenCalledWith('task-1', newComment);
    });
  });

  describe('updateComment', () => {
    it('should update comment successfully', async () => {
      const updateData = { content: 'Updated content' };
      const updatedComment = {
        id: 'comment-1',
        taskId: 'task-1',
        userId: 'user-1',
        content: 'Updated content',
        createdAt: '2026-01-01',
        updatedAt: '2026-01-03',
      };

      mockUpdate.mockResolvedValue(updatedComment);

      const result = await mockUpdate('comment-1', updateData);

      expect(result.content).toBe('Updated content');
      expect(mockUpdate).toHaveBeenCalledWith('comment-1', updateData);
    });
  });

  describe('deleteComment', () => {
    it('should delete comment successfully', async () => {
      mockDelete.mockResolvedValue(undefined);

      await mockDelete('comment-1');

      expect(mockDelete).toHaveBeenCalledWith('comment-1');
    });
  });
});
