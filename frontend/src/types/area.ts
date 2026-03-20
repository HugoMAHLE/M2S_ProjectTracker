/**
 * Area Types
 * Frontend type definitions for areas
 */

/**
 * Area Response
 */
export interface Area {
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
 * Paginated Area Response
 */
export interface PaginatedAreaResponse {
  data: Area[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
