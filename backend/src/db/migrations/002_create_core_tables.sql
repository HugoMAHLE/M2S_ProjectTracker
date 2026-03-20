-- Migration: Create core data model tables
-- Date: 2026-03-17
-- Tables: areas, workspaces, workspace_members, projects, phases, tasks, activities

-- =============================================
-- ENUM TYPES
-- =============================================

-- Create enum type for task status
DO $$ BEGIN
    CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'in_review', 'done', 'blocked');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum type for task priority
DO $$ BEGIN
    CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum type for project status
DO $$ BEGIN
    CREATE TYPE project_status AS ENUM ('planning', 'active', 'on_hold', 'completed', 'archived');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum type for workspace member role
DO $$ BEGIN
    CREATE TYPE workspace_member_role AS ENUM ('owner', 'admin', 'member', 'viewer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =============================================
-- AREAS TABLE
-- =============================================

-- Create areas table (organizational areas/departments)
CREATE TABLE IF NOT EXISTS areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for areas
CREATE INDEX IF NOT EXISTS idx_areas_name ON areas(name);

-- =============================================
-- WORKSPACES TABLE
-- =============================================

-- Create workspaces table (group of projects under an organization)
CREATE TABLE IF NOT EXISTS workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for workspaces
CREATE INDEX IF NOT EXISTS idx_workspaces_name ON workspaces(name);
CREATE INDEX IF NOT EXISTS idx_workspaces_owner_id ON workspaces(owner_id);

-- =============================================
-- WORKSPACE MEMBERS TABLE
-- =============================================

-- Create workspace_members table (many-to-many relationship)
CREATE TABLE IF NOT EXISTS workspace_members (
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role workspace_member_role DEFAULT 'member',
    joined_at TIMESTAMP DEFAULT NOW(),
    PRIMARY KEY (workspace_id, user_id)
);

-- Create indexes for workspace_members
CREATE INDEX IF NOT EXISTS idx_workspace_members_user_id ON workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace_id ON workspace_members(workspace_id);

-- =============================================
-- PROJECTS TABLE
-- =============================================

-- Create projects table (container for phases and tasks)
CREATE TABLE IF NOT EXISTS projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status project_status DEFAULT 'planning',
    start_date DATE,
    end_date DATE,
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for projects
CREATE INDEX IF NOT EXISTS idx_projects_name ON projects(name);
CREATE INDEX IF NOT EXISTS idx_projects_workspace_id ON projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON projects(owner_id);

-- =============================================
-- PHASES TABLE
-- =============================================

-- Create phases table (logical grouping within a project)
CREATE TABLE IF NOT EXISTS phases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    "order" INTEGER DEFAULT 0,
    start_date DATE,
    end_date DATE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for phases
CREATE INDEX IF NOT EXISTS idx_phases_name ON phases(name);
CREATE INDEX IF NOT EXISTS idx_phases_project_id ON phases(project_id);
CREATE INDEX IF NOT EXISTS idx_phases_order ON phases("order");

-- =============================================
-- TASKS TABLE
-- =============================================

-- Create tasks table (work item in a phase)
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phase_id UUID REFERENCES phases(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status task_status DEFAULT 'todo',
    priority task_priority DEFAULT 'medium',
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    estimated_hours DECIMAL(10, 2),
    actual_hours DECIMAL(10, 2),
    start_date DATE,
    due_date DATE,
    "order" INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for tasks
CREATE INDEX IF NOT EXISTS idx_tasks_title ON tasks(title);
CREATE INDEX IF NOT EXISTS idx_tasks_phase_id ON tasks(phase_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_order ON tasks("order");
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);

-- =============================================
-- ACTIVITIES TABLE
-- =============================================

-- Create activities table (smallest work unit within a task)
CREATE TABLE IF NOT EXISTS activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status task_status DEFAULT 'todo',
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    estimated_minutes INTEGER,
    actual_minutes INTEGER,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for activities
CREATE INDEX IF NOT EXISTS idx_activities_title ON activities(title);
CREATE INDEX IF NOT EXISTS idx_activities_task_id ON activities(task_id);
CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);
CREATE INDEX IF NOT EXISTS idx_activities_assigned_to ON activities(assigned_to);
CREATE INDEX IF NOT EXISTS idx_activities_created_by ON activities(created_by);

-- =============================================
-- UPDATED_AT TRIGGERS
-- =============================================

-- Create trigger to update updated_at on areas update
DROP TRIGGER IF EXISTS update_areas_updated_at ON areas;
CREATE TRIGGER update_areas_updated_at
    BEFORE UPDATE ON areas
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to update updated_at on workspaces update
DROP TRIGGER IF EXISTS update_workspaces_updated_at ON workspaces;
CREATE TRIGGER update_workspaces_updated_at
    BEFORE UPDATE ON workspaces
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to update updated_at on projects update
DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to update updated_at on phases update
DROP TRIGGER IF EXISTS update_phases_updated_at ON phases;
CREATE TRIGGER update_phases_updated_at
    BEFORE UPDATE ON phases
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to update updated_at on tasks update
DROP TRIGGER IF EXISTS update_tasks_updated_at ON tasks;
CREATE TRIGGER update_tasks_updated_at
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create trigger to update updated_at on activities update
DROP TRIGGER IF EXISTS update_activities_updated_at ON activities;
CREATE TRIGGER update_activities_updated_at
    BEFORE UPDATE ON activities
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- COMMENTS
-- =============================================

COMMENT ON TABLE areas IS 'Organizational areas/departments';
COMMENT ON TABLE workspaces IS 'Group of projects under an organization';
COMMENT ON TABLE workspace_members IS 'Many-to-many relationship between workspaces and users';
COMMENT ON TABLE projects IS 'Container for phases and tasks';
COMMENT ON TABLE phases IS 'Logical grouping within a project';
COMMENT ON TABLE tasks IS 'Work item in a phase';
COMMENT ON TABLE activities IS 'Smallest work unit within a task';

COMMENT ON COLUMN areas.name IS 'Name of the area/department';
COMMENT ON COLUMN areas.description IS 'Description of the area/department';
COMMENT ON COLUMN workspaces.name IS 'Name of the workspace';
COMMENT ON COLUMN workspaces.description IS 'Description of the workspace';
COMMENT ON COLUMN workspaces.owner_id IS 'User who owns this workspace';
COMMENT ON TABLE workspace_members IS 'Members of a workspace with their roles';
COMMENT ON COLUMN projects.name IS 'Name of the project';
COMMENT ON COLUMN projects.description IS 'Description of the project';
COMMENT ON COLUMN projects.status IS 'Current status: planning, active, on_hold, completed, archived';
COMMENT ON COLUMN projects.start_date IS 'Planned start date';
COMMENT ON COLUMN projects.end_date IS 'Planned end date';
COMMENT ON COLUMN projects.owner_id IS 'User who owns this project';
COMMENT ON COLUMN phases.name IS 'Name of the phase';
COMMENT ON COLUMN phases.description IS 'Description of the phase';
COMMENT ON COLUMN phases.order IS 'Display order within the project';
COMMENT ON COLUMN phases.start_date IS 'Planned start date';
COMMENT ON COLUMN phases.end_date IS 'Planned end date';
COMMENT ON COLUMN tasks.title IS 'Title of the task';
COMMENT ON COLUMN tasks.description IS 'Description of the task';
COMMENT ON COLUMN tasks.status IS 'Current status: todo, in_progress, in_review, done, blocked';
COMMENT ON COLUMN tasks.priority IS 'Priority level: low, medium, high, urgent';
COMMENT ON COLUMN tasks.assigned_to IS 'User assigned to this task';
COMMENT ON COLUMN tasks.estimated_hours IS 'Estimated hours to complete';
COMMENT ON COLUMN tasks.actual_hours IS 'Actual hours spent';
COMMENT ON COLUMN tasks.start_date IS 'Actual start date';
COMMENT ON COLUMN tasks.due_date IS 'Due date';
COMMENT ON COLUMN tasks.order IS 'Display order within the phase';
COMMENT ON COLUMN tasks.created_by IS 'User who created this task';
COMMENT ON COLUMN activities.title IS 'Title of the activity';
COMMENT ON COLUMN activities.description IS 'Description of the activity';
COMMENT ON COLUMN activities.status IS 'Current status: todo, in_progress, in_review, done, blocked';
COMMENT ON COLUMN activities.assigned_to IS 'User assigned to this activity';
COMMENT ON COLUMN activities.estimated_minutes IS 'Estimated minutes to complete';
COMMENT ON COLUMN activities.actual_minutes IS 'Actual minutes spent';
COMMENT ON COLUMN activities.started_at IS 'When the activity was started';
COMMENT ON COLUMN activities.completed_at IS 'When the activity was completed';
COMMENT ON COLUMN activities.created_by IS 'User who created this activity';
