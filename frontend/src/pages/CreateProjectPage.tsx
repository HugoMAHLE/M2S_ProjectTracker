import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectService } from '../services/projectService';
import { workspaceService } from '../services/workspaceService';
import './CreateProjectPage.css';

export function CreateProjectPage(): JSX.Element {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workspaceId, setWorkspaceId] = useState<string>('');
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWorkspaces = async () => {
      try {
        const response = await workspaceService.getAll(1, 100);
        if (response.data.length > 0) {
          setWorkspaces(response.data);
          setWorkspaceId(response.data[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch workspaces:', err);
        setError('Failed to load workspaces. Please try again.');
      } finally {
        setIsLoadingWorkspaces(false);
      }
    };

    fetchWorkspaces();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      setError('Project name is required');
      return;
    }

    if (!workspaceId) {
      setError('No workspace available. Please create a workspace first.');
      return;
    }



    try {
      setIsLoading(true);
      setError(null);
      
      const project = await projectService.create({
        name: name.trim(),
        description: description.trim() || undefined,
        workspaceId,
      });
      
      // Redirect to the project's kanban board
      navigate(`/projects/${project.id}/kanban`);
    } catch (err: any) {
      console.error('Failed to create project:', err);
      setError(err?.response?.data?.error?.message || 'Failed to create project. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/projects');
  };

  return (
    <div className="create-project-page">
      <div className="create-project-container">
        <h1>Create New Project</h1>
        <p className="subtitle">Fill in the details to create a new project</p>

        <form onSubmit={handleSubmit} className="create-project-form">
          {error && (
            <div className="error-message">{error}</div>
          )}

          <div className="form-group">
            <label htmlFor="name">Project Name *</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter project name"
              disabled={isLoading}
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter project description (optional)"
              disabled={isLoading}
              rows={4}
            />
          </div>

          <div className="form-group">
            <label htmlFor="workspace">Workspace *</label>
            <select
              id="workspace"
              value={workspaceId}
              onChange={(e) => {
                if (e.target.value === '__create_workspace__') {
                  navigate('/workspaces/new');
                } else {
                  setWorkspaceId(e.target.value);
                }
              }}
              disabled={isLoading || isLoadingWorkspaces}
              required
            >
              {isLoadingWorkspaces ? (
                <option value="">Loading workspaces...</option>
              ) : workspaces.length === 0 ? (
                <>
                  <option value="">No workspaces available</option>
                  <option value="__create_workspace__">+ Create new workspace</option>
                </>
              ) : (
                workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={handleCancel}
              className="btn-secondary"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
