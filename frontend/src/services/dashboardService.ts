import api from './api';

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
}

export interface DashboardTask {
  id: string;
  phaseId: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  startDate: string | null;
  dueDate: string | null;
  order: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardActivity {
  id: string;
  type: string;
  description: string;
  createdAt: string;
  userId: string;
  projectId: string | null;
  taskId: string | null;
}

export interface DashboardData {
  stats: DashboardStats;
  myTasks: DashboardTask[];
  upcomingDeadlines: DashboardTask[];
  recentActivity: DashboardActivity[];
}

export interface ProjectAnalytics {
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
}

export interface WorkspaceOverview {
  projects: Array<{
    id: string;
    workspaceId: string;
    name: string;
    description: string | null;
    status: string;
    startDate: string | null;
    endDate: string | null;
    ownerId: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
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
}

export const dashboardService = {
  async getDashboard(): Promise<DashboardData> {
    const response = await api.get<{ data: DashboardData }>('/dashboard');
    return response.data.data;
  },

  async getProjectAnalytics(projectId: string): Promise<ProjectAnalytics> {
    const response = await api.get<{ data: ProjectAnalytics }>(`/projects/${projectId}/analytics`);
    return response.data.data;
  },

  async getWorkspaceOverview(workspaceId: string): Promise<WorkspaceOverview> {
    const response = await api.get<{ data: WorkspaceOverview }>(`/workspaces/${workspaceId}/overview`);
    return response.data.data;
  },

  async exportProject(projectId: string, format: string = 'csv'): Promise<Blob> {
    const response = await api.get(`/projects/${projectId}/export`, {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },
};
