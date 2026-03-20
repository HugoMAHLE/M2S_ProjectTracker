import api from './api';
import type {
  Activity,
  CreateActivityRequest,
  UpdateActivityRequest,
  PaginatedActivityResponse,
  ActivityStatus,
} from '../types/activity';

const ACTIVITIES_ENDPOINT = '/activities';

/**
 * Activity Service
 * API calls for activities
 */
export const activityService = {
  /**
   * Get all activities with optional filters
   */
  async getAll(
    options: {
      taskId?: string;
      status?: ActivityStatus;
      assignedTo?: string;
      createdBy?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedActivityResponse> {
    const response = await api.get<PaginatedActivityResponse>(ACTIVITIES_ENDPOINT, {
      params: options,
    });
    return response.data;
  },

  /**
   * Get activity by ID
   */
  async getById(id: string): Promise<Activity> {
    const response = await api.get<{ data: Activity }>(`${ACTIVITIES_ENDPOINT}/${id}`);
    return response.data.data;
  },

  /**
   * Create a new activity
   */
  async create(data: CreateActivityRequest): Promise<Activity> {
    const response = await api.post<{ data: Activity }>(ACTIVITIES_ENDPOINT, data);
    return response.data.data;
  },

  /**
   * Update an activity
   */
  async update(id: string, data: UpdateActivityRequest): Promise<Activity> {
    const response = await api.patch<{ data: Activity }>(`${ACTIVITIES_ENDPOINT}/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete an activity
   */
  async delete(id: string): Promise<void> {
    await api.delete(`${ACTIVITIES_ENDPOINT}/${id}`);
  },

  /**
   * Update activity status
   */
  async updateStatus(id: string, status: ActivityStatus): Promise<Activity> {
    const response = await api.patch<{ data: Activity }>(`${ACTIVITIES_ENDPOINT}/${id}/status`, {
      status,
    });
    return response.data.data;
  },
};
