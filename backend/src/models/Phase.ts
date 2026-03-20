/**
 * Phase Entity Interface
 */
export interface Phase {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  order: number;
  startDate: Date | null;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Phase Response DTO
 */
export interface PhaseResponse {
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
 * Phase List Options
 */
export interface PhaseListOptions {
  projectId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'order' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Paginated Phase Response
 */
export interface PaginatedPhaseResponse {
  data: PhaseResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  links: {
    self: string;
    next: string | null;
    prev: string | null;
  };
}

/**
 * Convert Phase to PhaseResponse
 */
export function toPhaseResponse(phase: Phase): PhaseResponse {
  return {
    id: phase.id,
    projectId: phase.projectId,
    name: phase.name,
    description: phase.description,
    order: phase.order,
    startDate: phase.startDate ? phase.startDate.toISOString().split('T')[0] : null,
    endDate: phase.endDate ? phase.endDate.toISOString().split('T')[0] : null,
    createdAt: phase.createdAt.toISOString(),
    updatedAt: phase.updatedAt.toISOString(),
  };
}
