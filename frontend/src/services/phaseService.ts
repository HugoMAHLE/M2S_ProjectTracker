import api from './api';
import type {
  Phase,
  CreatePhaseRequest,
  UpdatePhaseRequest,
  PaginatedPhaseResponse,
} from '../types/phase';

const PHASES_ENDPOINT = '/phases';

/**
 * Phase Service
 * API calls for phases
 */
export const phaseService = {
  /**
   * Get all phases with optional filters
   */
  async getAll(
    options: {
      projectId?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedPhaseResponse> {
    const response = await api.get<PaginatedPhaseResponse>(PHASES_ENDPOINT, {
      params: options,
    });
    return response.data;
  },

  /**
   * Get phase by ID
   */
  async getById(id: string): Promise<Phase> {
    const response = await api.get<{ data: Phase }>(`${PHASES_ENDPOINT}/${id}`);
    return response.data.data;
  },

  /**
   * Create a new phase
   */
  async create(data: CreatePhaseRequest): Promise<Phase> {
    const response = await api.post<{ data: Phase }>(PHASES_ENDPOINT, data);
    return response.data.data;
  },

  /**
   * Update a phase
   */
  async update(id: string, data: UpdatePhaseRequest): Promise<Phase> {
    const response = await api.patch<{ data: Phase }>(`${PHASES_ENDPOINT}/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a phase
   */
  async delete(id: string): Promise<void> {
    await api.delete(`${PHASES_ENDPOINT}/${id}`);
  },
};
