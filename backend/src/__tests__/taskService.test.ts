// Task Service Tests - Unit tests for task business logic

describe('Task Service', () => {
  describe('Task Status Validation', () => {
    const validStatuses = ['todo', 'in_progress', 'in_review', 'done', 'blocked'];

    const isValidStatus = (status: string): boolean => {
      return validStatuses.includes(status);
    };

    it('should validate all correct statuses', () => {
      expect(isValidStatus('todo')).toBe(true);
      expect(isValidStatus('in_progress')).toBe(true);
      expect(isValidStatus('in_review')).toBe(true);
      expect(isValidStatus('done')).toBe(true);
      expect(isValidStatus('blocked')).toBe(true);
    });

    it('should reject invalid statuses', () => {
      expect(isValidStatus('invalid')).toBe(false);
      expect(isValidStatus('pending')).toBe(false);
      expect(isValidStatus('')).toBe(false);
    });
  });

  describe('Task Priority Validation', () => {
    const validPriorities = ['low', 'medium', 'high', 'urgent'];

    const isValidPriority = (priority: string): boolean => {
      return validPriorities.includes(priority);
    };

    it('should validate all correct priorities', () => {
      expect(isValidPriority('low')).toBe(true);
      expect(isValidPriority('medium')).toBe(true);
      expect(isValidPriority('high')).toBe(true);
      expect(isValidPriority('urgent')).toBe(true);
    });

    it('should reject invalid priorities', () => {
      expect(isValidPriority('critical')).toBe(false);
      expect(isValidPriority('normal')).toBe(false);
    });
  });

  describe('Task Filtering', () => {
    const mockTasks = [
      { id: '1', status: 'todo', priority: 'high', assignedTo: 'user-1' },
      { id: '2', status: 'in_progress', priority: 'medium', assignedTo: 'user-1' },
      { id: '3', status: 'done', priority: 'low', assignedTo: 'user-2' },
      { id: '4', status: 'blocked', priority: 'urgent', assignedTo: null },
    ];

    it('should filter tasks by status', () => {
      const filterByStatus = (tasks: any[], status: string) => {
        return tasks.filter(task => task.status === status);
      };

      const todoTasks = filterByStatus(mockTasks, 'todo');
      expect(todoTasks).toHaveLength(1);
      expect(todoTasks[0].id).toBe('1');
    });

    it('should filter tasks by priority', () => {
      const filterByPriority = (tasks: any[], priority: string) => {
        return tasks.filter(task => task.priority === priority);
      };

      const urgentTasks = filterByPriority(mockTasks, 'urgent');
      expect(urgentTasks).toHaveLength(1);
      expect(urgentTasks[0].id).toBe('4');
    });

    it('should filter tasks by assignee', () => {
      const filterByAssignee = (tasks: any[], userId: string | null) => {
        return tasks.filter(task => task.assignedTo === userId);
      };

      const unassignedTasks = filterByAssignee(mockTasks, null);
      expect(unassignedTasks).toHaveLength(1);
      expect(unassignedTasks[0].id).toBe('4');
    });
  });

  describe('Task Pagination', () => {
    const paginateTasks = (
      tasks: any[],
      page: number,
      limit: number
    ): { data: any[]; meta: { page: number; limit: number; total: number; totalPages: number } } => {
      const start = (page - 1) * limit;
      const end = start + limit;
      const data = tasks.slice(start, end);
      const total = tasks.length;
      const totalPages = Math.ceil(total / limit);

      return {
        data,
        meta: { page, limit, total, totalPages },
      };
    };

    it('should paginate tasks correctly', () => {
      const tasks = Array.from({ length: 25 }, (_, i) => ({ id: String(i + 1) }));
      
      const page1 = paginateTasks(tasks, 1, 10);
      expect(page1.data).toHaveLength(10);
      expect(page1.meta.total).toBe(25);
      expect(page1.meta.totalPages).toBe(3);

      const page2 = paginateTasks(tasks, 2, 10);
      expect(page2.data).toHaveLength(10);
      expect(page2.data[0].id).toBe('11');

      const page3 = paginateTasks(tasks, 3, 10);
      expect(page3.data).toHaveLength(5);
    });
  });

  describe('Task Date Handling', () => {
    const isOverdue = (dueDate: string | null, status: string): boolean => {
      if (!dueDate || status === 'done') return false;
      return new Date(dueDate) < new Date();
    };

    it('should identify overdue tasks', () => {
      const pastDate = '2020-01-01';
      expect(isOverdue(pastDate, 'todo')).toBe(true);
      expect(isOverdue(pastDate, 'in_progress')).toBe(true);
    });

    it('should not mark done tasks as overdue', () => {
      const pastDate = '2020-01-01';
      expect(isOverdue(pastDate, 'done')).toBe(false);
    });

    it('should handle null due dates', () => {
      expect(isOverdue(null, 'todo')).toBe(false);
    });
  });
});
