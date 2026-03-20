import api from './api';
import type {
  Area,
  CreateAreaRequest,
  UpdateAreaRequest,
  PaginatedAreaResponse,
} from '../types/area';

const AREAS_ENDPOINT = '/areas';

/**
 * Area Service
 * API calls for areas
 */
export const areaService = {
  /**
   * Get all areas with pagination
   */
  async getAll(page = 1, limit = 20): Promise<PaginatedAreaResponse> {
    const response = await api.get<PaginatedAreaResponse>(AREAS_ENDPOINT, {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Get area by ID
   */
  async getById(id: string): Promise<Area> {
    const response = await api.get<{ data: Area }>(`${AREAS_ENDPOINT}/${id}`);
    return response.data.data;
  },

  /**
   * Create a new area
   */
  async create(data: CreateAreaRequest): Promise<Area> {
    const response = await api.post<{ data: Area }>(AREAS_ENDPOINT, data);
    return response.data.data;
  },

  /**
   * Update an area
   */
  async update(id: string, data: UpdateAreaRequest): Promise<Area> {
    const response = await api.patch<{ data: Area }>(`${AREAS_ENDPOINT}/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete an area
   */
  async delete(id: string): Promise<void> {
    await api.delete(`${AREAS_ENDPOINT}/${id}`);
  },
};
