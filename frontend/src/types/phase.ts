/**
 * Phase Types
 * Frontend type definitions for phases
 */

/**
 * Phase Response
 */
export interface Phase {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  order: number;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Phase Request
 */
export interface CreatePhaseRequest {
  projectId: string;
  name: string;
  description?: string;
  order?: number;
  startDate?: string;
  endDate?: string;
}

/**
 * Update Phase Request
 */
export interface UpdatePhaseRequest {
  name?: string;
  description?: string;
  order?: number;
  startDate?: string;
  endDate?: string;
}

/**
 * Paginated Phase Response
 */
export interface PaginatedPhaseResponse {
  data: Phase[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
