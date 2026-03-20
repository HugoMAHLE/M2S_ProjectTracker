import { database } from '../config/database.js';
import { Workspace, WorkspaceMember, WorkspaceMemberRole } from '../models/Workspace.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Workspace
 */
interface WorkspaceRow {
  id: string;
  name: string;
  description: string | null;
  owner_id: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Database row type for Workspace Member
 */
interface WorkspaceMemberRow {
  workspace_id: string;
  user_id: string;
  role: WorkspaceMemberRole;
  joined_at: Date;
}

/**
 * Convert database row to Workspace object
 */
function mapRowToWorkspace(row: WorkspaceRow): Workspace {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    ownerId: row.owner_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Convert database row to WorkspaceMember object
 */
function mapRowToWorkspaceMember(row: WorkspaceMemberRow): WorkspaceMember {
  return {
    workspaceId: row.workspace_id,
    userId: row.user_id,
    role: row.role,
    joinedAt: row.joined_at,
  };
}

/**
 * Workspace Repository
 * Handles all database operations for workspaces
 */
export const workspaceRepository = {
  /**
   * Find all workspaces with pagination
   */
  async findAll(page = 1, limit = 20): Promise<{ workspaces: Workspace[]; total: number }> {
    try {
      const offset = (page - 1) * limit;

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>('SELECT COUNT(*) as count FROM workspaces'),
        database.query<WorkspaceRow>(
          'SELECT * FROM workspaces ORDER BY name LIMIT $1 OFFSET $2',
          [limit, offset]
        ),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const workspaces = dataResult.rows.map(mapRowToWorkspace);

      return { workspaces, total };
    } catch (error) {
      logger.error({ error, page, limit }, 'Error finding all workspaces');
      throw error;
    }
  },

  /**
   * Find workspaces by user ID (where user is a member)
   */
  async findByUserId(
    userId: string,
    page = 1,
    limit = 20
  ): Promise<{ workspaces: Workspace[]; total: number }> {
    try {
      const offset = (page - 1) * limit;

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>(
          `SELECT COUNT(*) as count FROM workspaces w
           INNER JOIN workspace_members wm ON w.id = wm.workspace_id
           WHERE wm.user_id = $1`,
          [userId]
        ),
        database.query<WorkspaceRow>(
          `SELECT w.* FROM workspaces w
           INNER JOIN workspace_members wm ON w.id = wm.workspace_id
           WHERE wm.user_id = $1
           ORDER BY w.name LIMIT $2 OFFSET $3`,
          [userId, limit, offset]
        ),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const workspaces = dataResult.rows.map(mapRowToWorkspace);

      return { workspaces, total };
    } catch (error) {
      logger.error({ userId, error, page, limit }, 'Error finding workspaces by user ID');
      throw error;
    }
  },

  /**
   * Find workspace by ID
   */
  async findById(id: string): Promise<Workspace | null> {
    try {
      const result = await database.query<WorkspaceRow>('SELECT * FROM workspaces WHERE id = $1', [
        id,
      ]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToWorkspace(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding workspace by ID');
      throw error;
    }
  },

  /**
   * Find workspace by name
   */
  async findByName(name: string): Promise<Workspace | null> {
    try {
      const result = await database.query<WorkspaceRow>('SELECT * FROM workspaces WHERE name = $1', [
        name,
      ]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToWorkspace(result.rows[0]);
    } catch (error) {
      logger.error({ name, error }, 'Error finding workspace by name');
      throw error;
    }
  },

  /**
   * Create a new workspace
   */
  async create(data: {
    name: string;
    description?: string;
    ownerId: string;
  }): Promise<Workspace> {
    try {
      const result = await database.query<WorkspaceRow>(
        'INSERT INTO workspaces (name, description, owner_id) VALUES ($1, $2, $3) RETURNING *',
        [data.name, data.description || null, data.ownerId]
      );

      const workspace = mapRowToWorkspace(result.rows[0]);

      // Add owner as a member with 'owner' role
      await database.query(
        'INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ($1, $2, $3)',
        [workspace.id, data.ownerId, 'owner']
      );

      return workspace;
    } catch (error) {
      logger.error({ data, error }, 'Error creating workspace');
      throw error;
    }
  },

  /**
   * Update a workspace
   */
  async update(
    id: string,
    data: { name?: string; description?: string }
  ): Promise<Workspace | null> {
    try {
      const updates: string[] = [];
      const values: (string | null)[] = [];
      let paramIndex = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(data.name);
      }

      if (data.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(data.description);
      }

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await database.query<WorkspaceRow>(
        `UPDATE workspaces SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToWorkspace(result.rows[0]);
    } catch (error) {
      logger.error({ id, data, error }, 'Error updating workspace');
      throw error;
    }
  },

  /**
   * Delete a workspace
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query('DELETE FROM workspaces WHERE id = $1', [id]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ id, error }, 'Error deleting workspace');
      throw error;
    }
  },

  // Workspace Members

  /**
   * Get all members of a workspace
   */
  async getMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    try {
      const result = await database.query<WorkspaceMemberRow>(
        'SELECT * FROM workspace_members WHERE workspace_id = $1 ORDER BY joined_at',
        [workspaceId]
      );

      return result.rows.map(mapRowToWorkspaceMember);
    } catch (error) {
      logger.error({ workspaceId, error }, 'Error getting workspace members');
      throw error;
    }
  },

  /**
   * Check if user is a member of workspace
   */
  async isMember(workspaceId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
        [workspaceId, userId]
      );

      return result.rows.length > 0;
    } catch (error) {
      logger.error({ workspaceId, userId, error }, 'Error checking workspace membership');
      throw error;
    }
  },

  /**
   * Get member role in workspace
   */
  async getMemberRole(
    workspaceId: string,
    userId: string
  ): Promise<WorkspaceMemberRole | null> {
    try {
      const result = await database.query<WorkspaceMemberRow>(
        'SELECT * FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
        [workspaceId, userId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0].role;
    } catch (error) {
      logger.error({ workspaceId, userId, error }, 'Error getting member role');
      throw error;
    }
  },

  /**
   * Add a member to workspace
   */
  async addMember(
    workspaceId: string,
    userId: string,
    role: WorkspaceMemberRole = 'member'
  ): Promise<WorkspaceMember> {
    try {
      const result = await database.query<WorkspaceMemberRow>(
        'INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ($1, $2, $3) RETURNING *',
        [workspaceId, userId, role]
      );

      return mapRowToWorkspaceMember(result.rows[0]);
    } catch (error) {
      logger.error({ workspaceId, userId, role, error }, 'Error adding workspace member');
      throw error;
    }
  },

  /**
   * Update member role
   */
  async updateMemberRole(
    workspaceId: string,
    userId: string,
    role: WorkspaceMemberRole
  ): Promise<WorkspaceMember | null> {
    try {
      const result = await database.query<WorkspaceMemberRow>(
        'UPDATE workspace_members SET role = $1 WHERE workspace_id = $2 AND user_id = $3 RETURNING *',
        [role, workspaceId, userId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToWorkspaceMember(result.rows[0]);
    } catch (error) {
      logger.error({ workspaceId, userId, role, error }, 'Error updating member role');
      throw error;
    }
  },

  /**
   * Remove member from workspace
   */
  async removeMember(workspaceId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        'DELETE FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
        [workspaceId, userId]
      );

      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ workspaceId, userId, error }, 'Error removing workspace member');
      throw error;
    }
  },
};

