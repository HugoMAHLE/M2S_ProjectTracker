import { areaRepository } from '../repositories/areaRepository.js';
import { Area, AreaResponse, CreateAreaRequest, UpdateAreaRequest, toAreaResponse } from '../models/Area.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for area operations
 */
export class AreaError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'AreaError';
  }
}

/**
 * Area Service
 * Business logic for area operations
 */
export const areaService = {
  /**
   * Get all areas with pagination
   */
  async getAll(page = 1, limit = 20): Promise<{
    data: AreaResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { areas, total } = await areaRepository.findAll(page, limit);
    const totalPages = Math.ceil(total / limit);

    return {
      data: areas.map(toAreaResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get area by ID
   */
  async getById(id: string): Promise<AreaResponse> {
    const area = await areaRepository.findById(id);

    if (!area) {
      throw new AreaError('Area not found', 'area_not_found', 404);
    }

    return toAreaResponse(area);
  },

  /**
   * Create a new area
   */
  async create(data: CreateAreaRequest): Promise<AreaResponse> {
    // Check if area with same name exists
    const existingArea = await areaRepository.findByName(data.name);
    if (existingArea) {
      throw new AreaError('Area with this name already exists', 'area_exists', 409);
    }

    const area = await areaRepository.create(data);
    logger.info({ areaId: area.id }, 'Area created successfully');

    return toAreaResponse(area);
  },

  /**
   * Update an area
   */
  async update(id: string, data: UpdateAreaRequest): Promise<AreaResponse> {
    // Check if area exists
    const existingArea = await areaRepository.findById(id);
    if (!existingArea) {
      throw new AreaError('Area not found', 'area_not_found', 404);
    }

    // Check if new name conflicts with another area
    if (data.name && data.name !== existingArea.name) {
      const duplicateArea = await areaRepository.findByName(data.name);
      if (duplicateArea) {
        throw new AreaError('Area with this name already exists', 'area_exists', 409);
      }
    }

    const area = await areaRepository.update(id, data);

    if (!area) {
      throw new AreaError('Area not found', 'area_not_found', 404);
    }

    logger.info({ areaId: id }, 'Area updated successfully');

    return toAreaResponse(area);
  },

  /**
   * Delete an area
   */
  async delete(id: string): Promise<void> {
    const existingArea = await areaRepository.findById(id);
    if (!existingArea) {
      throw new AreaError('Area not found', 'area_not_found', 404);
    }

    const deleted = await areaRepository.delete(id);
    if (!deleted) {
      throw new AreaError('Failed to delete area', 'delete_failed', 500);
    }

    logger.info({ areaId: id }, 'Area deleted successfully');
  },
};
