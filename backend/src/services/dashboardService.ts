import { taskRepository } from '../repositories/taskRepository.js';
import { projectRepository } from '../repositories/projectRepository.js';
import { phaseRepository } from '../repositories/phaseRepository.js';
import { workspaceRepository } from '../repositories/workspaceRepository.js';
import { activityLogRepository } from '../repositories/activityLogRepository.js';
import { toProjectResponse, type ProjectResponse } from '../models/Project.js';
import { toTaskResponse, type TaskResponse } from '../models/Task.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for dashboard operations
 */
export class DashboardError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'DashboardError';
  }
}

/**
 * Dashboard Service
 * Business logic for dashboard and analytics operations
 */
export const dashboardService = {
  /**
   * Get user dashboard data
   * Returns tasks assigned to user, upcoming deadlines, and recent activity
   */
  async getUserDashboard(userId: string): Promise<{
    stats: {
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
      overdueTasks: number;
    };
    myTasks: TaskResponse[];
    upcomingDeadlines: TaskResponse[];
    recentActivity: Array<{
      id: string;
      type: string;
      description: string;
      createdAt: string;
      userId: string;
      projectId: string | null;
      taskId: string | null;
    }>;
  }> {
    // Get tasks assigned to user
    const { tasks: myTasks } = await taskRepository.findAll({
      assignedTo: userId,
      limit: 20,
      sortBy: 'dueDate',
      sortOrder: 'asc',
    });

    // Get upcoming deadlines (tasks due in next 7 days)
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    
    const { tasks: allUserTasks } = await taskRepository.findAll({
      assignedTo: userId,
      limit: 100,
    });

    const upcomingDeadlines = allUserTasks
      .filter(task => {
        if (!task.dueDate) return false;
        const dueDate = new Date(task.dueDate);
        return dueDate >= now && dueDate <= nextWeek;
      })
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 10)
      .map(toTaskResponse);

    // Calculate stats
    const totalTasks = allUserTasks.length;
    const completedTasks = allUserTasks.filter(t => t.status === 'done').length;
    const inProgressTasks = allUserTasks.filter(t => t.status === 'in_progress').length;
    const overdueTasks = allUserTasks.filter(t => {
      if (!t.dueDate || t.status === 'done') return false;
      return new Date(t.dueDate) < now;
    }).length;

    // Get recent activity for user's projects
    const { logs: recentLogs } = await activityLogRepository.findAll({
      limit: 10,
    });

    const recentActivity = recentLogs.map(log => ({
      id: log.id,
      type: log.action,
      description: `${log.action} on ${log.entityType}`,
      createdAt: log.createdAt.toISOString(),
      userId: log.userId || '',
      projectId: log.entityType === 'project' ? log.entityId : null,
      taskId: log.entityType === 'task' ? log.entityId : null,
    }));

    return {
      stats: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks,
      },
      myTasks: myTasks.map(toTaskResponse),
      upcomingDeadlines,
      recentActivity,
    };
  },

  /**
   * Get project analytics
   * Returns completion rate, velocity, and burndown data
   */
  async getProjectAnalytics(projectId: string, userId: string): Promise<{
    completionRate: number;
    totalTasks: number;
    completedTasks: number;
    tasksByStatus: {
      todo: number;
      in_progress: number;
      in_review: number;
      done: number;
      blocked: number;
    };
    velocity: Array<{
      date: string;
      completed: number;
    }>;
    burndown: Array<{
      date: string;
      remaining: number;
      ideal: number;
    }>;
    tasksByPriority: {
      low: number;
      medium: number;
      high: number;
      urgent: number;
    };
  }> {
    // Check access
    const hasAccess = await projectRepository.hasAccess(projectId, userId);
    if (!hasAccess) {
      throw new DashboardError('Access denied', 'access_denied', 403);
    }

    // Get phases and tasks
    const { phases } = await phaseRepository.findAll({ projectId, limit: 100 });

    let totalTasks = 0;
    let completedTasks = 0;
    const tasksByStatus = {
      todo: 0,
      in_progress: 0,
      in_review: 0,
      done: 0,
      blocked: 0,
    };
    const tasksByPriority = {
      low: 0,
      medium: 0,
      high: 0,
      urgent: 0,
    };

    const allTasks: Array<{ status: string; priority: string; updatedAt: Date }> = [];

    for (const phase of phases) {
      const { tasks } = await taskRepository.findAll({ phaseId: phase.id, limit: 200 });
      totalTasks += tasks.length;

      for (const task of tasks) {
        // Count by status
        if (task.status in tasksByStatus) {
          tasksByStatus[task.status as keyof typeof tasksByStatus]++;
        }
        // Count by priority
        if (task.priority in tasksByPriority) {
          tasksByPriority[task.priority as keyof typeof tasksByPriority]++;
        }
        // Count completed
        if (task.status === 'done') {
          completedTasks++;
        }

        allTasks.push({
          status: task.status,
          priority: task.priority,
          updatedAt: task.updatedAt,
        });
      }
    }

    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Calculate velocity (tasks completed per day over last 14 days)
    const velocity: Array<{ date: string; completed: number }> = [];
    const now = new Date();
    
    for (let i = 13; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      const completedOnDate = allTasks.filter(t => {
        if (t.status !== 'done') return false;
        const taskDate = t.updatedAt.toISOString().split('T')[0];
        return taskDate === dateStr;
      }).length;

      velocity.push({ date: dateStr, completed: completedOnDate });
    }

    // Calculate burndown
    const burndown: Array<{ date: string; remaining: number; ideal: number }> = [];
    const project = await projectRepository.findById(projectId);
    
    if (project && project.startDate && project.endDate) {
      const startDate = new Date(project.startDate);
      const endDate = new Date(project.endDate);
      const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000));
      const daysElapsed = Math.ceil((now.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000));
      
      const idealPerDay = totalTasks > 0 ? totalTasks / totalDays : 0;

      for (let i = 0; i <= Math.min(daysElapsed, totalDays); i++) {
        const date = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        const dateStr = date.toISOString().split('T')[0];
        
        const completedByDate = allTasks.filter(t => {
          if (t.status !== 'done') return false;
          const taskDate = t.updatedAt.toISOString().split('T')[0];
          return taskDate <= dateStr;
        }).length;

        const remaining = Math.max(0, totalTasks - completedByDate);
        const ideal = Math.max(0, Math.round(totalTasks - (idealPerDay * i)));

        burndown.push({ date: dateStr, remaining, ideal });
      }
    }

    return {
      completionRate,
      totalTasks,
      completedTasks,
      tasksByStatus,
      velocity,
      burndown,
      tasksByPriority,
    };
  },

  /**
   * Get workspace overview
   * Returns all projects and team workload
   */
  async getWorkspaceOverview(workspaceId: string, userId: string): Promise<{
    projects: ProjectResponse[];
    teamWorkload: Array<{
      userId: string;
      userName: string;
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
    }>;
    workspaceStats: {
      totalProjects: number;
      activeProjects: number;
      completedProjects: number;
      totalTasks: number;
    };
  }> {
    // Check membership
    const isMember = await workspaceRepository.isMember(workspaceId, userId);
    if (!isMember) {
      throw new DashboardError('Access denied', 'access_denied', 403);
    }

    // Get all projects in workspace
    const { projects, total } = await projectRepository.findAll({
      workspaceId,
      limit: 100,
    });

    const projectResponses = projects.map(toProjectResponse);

    // Calculate workspace stats
    const activeProjects = projects.filter(p => p.status === 'active').length;
    const completedProjects = projects.filter(p => p.status === 'completed').length;

    // Get all tasks across all projects
    let totalTasks = 0;
    for (const project of projects) {
      const { phases } = await phaseRepository.findAll({ projectId: project.id, limit: 50 });
      for (const phase of phases) {
        const { tasks } = await taskRepository.findAll({ phaseId: phase.id, limit: 200 });
        totalTasks += tasks.length;
      }
    }

    // Get team members and their workload
    const members = await workspaceRepository.getMembers(workspaceId);
    const teamWorkload: Array<{
      userId: string;
      userName: string;
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
    }> = [];

    for (const member of members) {
      const { tasks } = await taskRepository.findAll({
        assignedTo: member.userId,
        limit: 200,
      });

      const totalMemberTasks = tasks.length;
      const completedMemberTasks = tasks.filter(t => t.status === 'done').length;
      const inProgressMemberTasks = tasks.filter(t => t.status === 'in_progress').length;

      teamWorkload.push({
        userId: member.userId,
        userName: `User ${member.userId.slice(0, 8)}`, // Would normally fetch user name
        totalTasks: totalMemberTasks,
        completedTasks: completedMemberTasks,
        inProgressTasks: inProgressMemberTasks,
      });
    }

    return {
      projects: projectResponses,
      teamWorkload,
      workspaceStats: {
        totalProjects: total,
        activeProjects,
        completedProjects,
        totalTasks,
      },
    };
  },

  /**
   * Export project data as CSV
   */
  async exportProjectAsCsv(projectId: string, userId: string): Promise<string> {
    // Check access
    const hasAccess = await projectRepository.hasAccess(projectId, userId);
    if (!hasAccess) {
      throw new DashboardError('Access denied', 'access_denied', 403);
    }

    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new DashboardError('Project not found', 'project_not_found', 404);
    }

    // Get all tasks
    const { phases } = await phaseRepository.findAll({ projectId, limit: 100 });
    
    const rows: string[] = [];
    rows.push('Phase,Task Title,Status,Priority,Assigned To,Estimated Hours,Actual Hours,Start Date,Due Date');

    for (const phase of phases) {
      const { tasks } = await taskRepository.findAll({ phaseId: phase.id, limit: 200 });
      
      for (const task of tasks) {
        const row = [
          `"${phase.name}"`,
          `"${task.title.replace(/"/g, '""')}"`,
          task.status,
          task.priority,
          task.assignedTo || '',
          task.estimatedHours || '',
          task.actualHours || '',
          task.startDate ? new Date(task.startDate).toISOString().split('T')[0] : '',
          task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
        ];
        rows.push(row.join(','));
      }
    }

    logger.info({ projectId, userId }, 'Project exported as CSV');

    return rows.join('\n');
  },
};
