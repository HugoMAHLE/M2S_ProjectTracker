import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectService, type GanttData, type GanttPhase, type ProjectProgress } from '../services/projectService';
import { phaseService } from '../services/phaseService';
import { taskService } from '../services/taskService';
import { dashboardService, type ProjectAnalytics } from '../services/dashboardService';
import type { Project } from '../types/project';
import type { Phase } from '../types/phase';
import type { Task, TaskPriority, CreateTaskRequest, UpdateTaskRequest } from '../types/task';
import { KanbanBoard } from '../components/kanban/KanbanBoard';
import { GanttChart } from '../components/gantt';
import { TaskStatusPieChart, ProjectVelocityChart, BurndownChart } from '../components/charts';
import './ProjectDetailPage.css';

type TabType = 'dashboard' | 'kanban' | 'gantt';

export function ProjectDetailPage(): JSX.Element {
  const { projectId } = useParams<{ projectId: string }>();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [project, setProject] = useState<Project | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [ganttData, setGanttData] = useState<GanttData | null>(null);
  const [progress, setProgress] = useState<ProjectProgress | null>(null);
  const [analytics, setAnalytics] = useState<ProjectAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddingPhase, setIsAddingPhase] = useState(false);
  const [newPhaseName, setNewPhaseName] = useState('');

  // Fetch basic project data
  useEffect(() => {
    if (!projectId) return;

    const fetchProjectData = async () => {
      try {
        setIsLoading(true);
        const projectData = await projectService.getById(projectId);
        setProject(projectData);

        const [phasesData, tasksData] = await Promise.all([
          phaseService.getAll({ projectId, limit: 100 }),
          taskService.getTasksByProject(projectId),
        ]);

        setPhases(phasesData.data);
        setTasks(tasksData);
      } catch (err) {
        console.error('Failed to fetch project data:', err);
        setError('Failed to load project data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProjectData();
  }, [projectId]);

  // Fetch Gantt data when gantt tab is active
  useEffect(() => {
    if (!projectId || activeTab !== 'gantt') return;

    const fetchGanttData = async () => {
      try {
        const [ganttResult, progressResult] = await Promise.all([
          projectService.getGanttData(projectId),
          projectService.getProgress(projectId),
        ]);
        setGanttData(ganttResult);
        setProgress(progressResult);
      } catch (err) {
        console.error('Failed to fetch Gantt data:', err);
      }
    };

    fetchGanttData();
  }, [projectId, activeTab]);

  // Fetch analytics when dashboard tab is active
  useEffect(() => {
    if (!projectId || activeTab !== 'dashboard') return;

    const fetchAnalytics = async () => {
      try {
        const data = await dashboardService.getProjectAnalytics(projectId);
        setAnalytics(data);
      } catch (err) {
        console.error('Failed to fetch analytics:', err);
      }
    };

    fetchAnalytics();
  }, [projectId, activeTab]);

  // Handle task update
  const handleUpdateTask = async (taskId: string, data: UpdateTaskRequest): Promise<void> => {
    const updatedTask = await taskService.update(taskId, data);
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? updatedTask : t))
    );
    // Refresh ganttData if gantt tab is active to reflect changes in Gantt chart
    if (activeTab === 'gantt' && projectId) {
      const ganttResult = await projectService.getGanttData(projectId);
      setGanttData(ganttResult);
    }
  };

  // Handle task create
  const handleCreateTask = async (data: CreateTaskRequest): Promise<Task> => {
    const newTask = await taskService.create(data);
    setTasks((prev) => [...prev, newTask]);
    return newTask;
  };

  // Handle task delete
  const handleDeleteTask = async (taskId: string): Promise<void> => {
    await taskService.delete(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  // Handle phase creation
  const handleCreatePhase = async (name: string): Promise<void> => {
    if (!projectId || !name.trim()) return;
    const newPhase = await phaseService.create({
      projectId,
      name: name.trim(),
    });
    setPhases((prev) => [...prev, newPhase]);
  };

  if (isLoading) {
    return (
      <div className="project-detail-loading">
        <div className="spinner"></div>
        <p>Loading project...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-detail-error">
        <p>{error || 'Project not found'}</p>
        <Link to="/projects" className="back-link">Back to Projects</Link>
      </div>
    );
  }

  return (
    <div className="project-detail-page">
      <div className="project-detail-header">
        <div className="project-detail-title">
          <Link to="/projects" className="back-link">
            ← Projects
          </Link>
          <h1>{project.name}</h1>
        </div>
      </div>

      <div className="project-detail-tabs">
        <button
          className={`tab-button ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`tab-button ${activeTab === 'kanban' ? 'active' : ''}`}
          onClick={() => setActiveTab('kanban')}
        >
          Kanban
        </button>
        <button
          className={`tab-button ${activeTab === 'gantt' ? 'active' : ''}`}
          onClick={() => setActiveTab('gantt')}
        >
          Gantt
        </button>
        <button
          className="tab-button tab-button-add"
          onClick={() => setIsAddingPhase(true)}
          title="Add Phase"
        >
          + Phase
        </button>
      </div>

      {isAddingPhase && (
        <div className="add-phase-form">
          <input
            type="text"
            placeholder="Phase name"
            value={newPhaseName}
            onChange={(e) => setNewPhaseName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newPhaseName.trim()) {
                handleCreatePhase(newPhaseName);
                setNewPhaseName('');
                setIsAddingPhase(false);
              } else if (e.key === 'Escape') {
                setIsAddingPhase(false);
                setNewPhaseName('');
              }
            }}
            autoFocus
          />
          <button
            onClick={() => {
              handleCreatePhase(newPhaseName);
              setNewPhaseName('');
              setIsAddingPhase(false);
            }}
            disabled={!newPhaseName.trim()}
          >
            Add
          </button>
          <button
            className="cancel-btn"
            onClick={() => {
              setIsAddingPhase(false);
              setNewPhaseName('');
            }}
          >
            Cancel
          </button>
        </div>
      )}

      <div className="project-detail-content">
        {activeTab === 'dashboard' && (
          <div className="dashboard-tab">
            {analytics ? (
              <>
                <div className="analytics-summary">
                  <div className="summary-card">
                    <span className="summary-value">{analytics.completionRate}%</span>
                    <span className="summary-label">Completion Rate</span>
                  </div>
                  <div className="summary-card">
                    <span className="summary-value">{analytics.totalTasks}</span>
                    <span className="summary-label">Total Tasks</span>
                  </div>
                  <div className="summary-card">
                    <span className="summary-value">{analytics.completedTasks}</span>
                    <span className="summary-label">Completed</span>
                  </div>
                  <div className="summary-card">
                    <span className="summary-value">{analytics.totalTasks - analytics.completedTasks}</span>
                    <span className="summary-label">Remaining</span>
                  </div>
                </div>

                <div className="charts-grid">
                  <TaskStatusPieChart data={analytics.tasksByStatus} />
                  <ProjectVelocityChart data={analytics.velocity} />
                  <BurndownChart data={analytics.burndown} />
                </div>
              </>
            ) : (
              <div className="dashboard-loading">
                <p>Loading analytics...</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'kanban' && (
          <div className="kanban-tab">
            <KanbanBoard
              tasks={tasks}
              phases={phases}
              onUpdateTask={handleUpdateTask}
              onCreateTask={handleCreateTask}
              onDeleteTask={handleDeleteTask}
            />
          </div>
        )}

        {activeTab === 'gantt' && (
          <div className="gantt-tab">
            {ganttData && ganttData.phases.length > 0 ? (
              <GanttChart
                phases={ganttData.phases}
                onTaskClick={(task) => console.log('Task clicked:', task)}
              />
            ) : (
              <div className="gantt-empty-state">
                <p>No phases or tasks found for this project.</p>
                <p>Add phases and tasks to see the Gantt chart.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
