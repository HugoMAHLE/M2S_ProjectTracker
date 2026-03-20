/**
 * Area Model
 * Represents organizational areas/departments
 */

/**
 * Area Entity Interface
 */
export interface Area {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Area Response DTO
 */
export interface AreaResponse {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Area Request
 */
export interface CreateAreaRequest {
  name: string;
  description?: string;
}

/**
 * Update Area Request
 */
export interface UpdateAreaRequest {
  name?: string;
  description?: string;
}

/**
 * Convert Area to AreaResponse
 */
export function toAreaResponse(area: Area): AreaResponse {
  return {
    id: area.id,
    name: area.name,
    description: area.description,
    createdAt: area.createdAt.toISOString(),
    updatedAt: area.updatedAt.toISOString(),
  };
}
