import api from './api';
import type { ActivityLog, ActivityLogQueryParams } from '../types/activity';

interface ActivityLogsResponse {
  data: ActivityLog[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Activity Log Service
 * Handles all activity log API calls
 */
export const activityLogService = {
  /**
   * Get activity logs with filters
   */
  async getAll(params: ActivityLogQueryParams): Promise<ActivityLogsResponse> {
    const response = await api.get<ActivityLogsResponse>('/activities', { params });
    return response.data;
  },

  /**
   * Get activity logs for a specific entity
   */
  async getByEntity(entityType: string, entityId: string, limit = 20): Promise<ActivityLog[]> {
    const response = await api.get<{ data: ActivityLog[] }>('/activities', {
      params: { entityType, entityId, limit },
    });
    return response.data.data;
  },
};
