/**
 * GanttChartPage Component
 * Page displaying the Gantt chart for a project
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { GanttChart } from '../../components/gantt';
import { projectService, type GanttData, type ProjectProgress } from '../../services/projectService';
import './GanttChartPage.css';
import './GanttChartPage.css';

export default function GanttChartPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [ganttData, setGanttData] = useState<GanttData | null>(null);
  const [progress, setProgress] = useState<ProjectProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!projectId) return;

    try {
      setLoading(true);
      setError(null);

      const [ganttDataResult, progressResult] = await Promise.all([
        projectService.getGanttData(projectId),
        projectService.getProgress(projectId),
      ]);

      setGanttData(ganttDataResult);
      setProgress(progressResult);
    } catch (err) {
      console.error('Failed to fetch Gantt data:', err);
      setError('Failed to load project data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleTaskClick = (task: { id: string; title: string }) => {
    console.log('Task clicked:', task);
    // TODO: Open task modal
  };

  if (loading) {
    return (
      <div className="gantt-page-loading">
        <div className="gantt-loading-spinner" />
        <p>Loading project data...</p>
      </div>
    );
  }

  if (error || !ganttData) {
    return (
      <div className="gantt-page-error">
        <p>{error || 'Failed to load project data'}</p>
        <button onClick={fetchData} className="gantt-retry-btn">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="gantt-page">
      <div className="gantt-page-header">
        <div className="gantt-breadcrumb">
          <Link to="/" className="gantt-breadcrumb-link">Projects</Link>
          <span className="gantt-breadcrumb-separator">/</span>
          <span className="gantt-breadcrumb-current">{ganttData.project.name}</span>
        </div>
        <div className="gantt-page-actions">
          <Link
            to={`/projects/${projectId}/kanban`}
            className="gantt-view-btn"
          >
            Kanban View
          </Link>
        </div>
      </div>

      <h1 className="gantt-page-title">{ganttData.project.name}</h1>

      {progress && (
        <div className="gantt-progress-panel">
          <div className="gantt-progress-grid">
            <div className="gantt-progress-card">
              <div className="gantt-progress-card-title">Overall Progress</div>
              <div className="gantt-progress-card-value">{progress.progressPercentage}%</div>
              <div className="gantt-progress-card-subtitle">
                {progress.completedTasks} of {progress.totalTasks} tasks completed
              </div>
            </div>

            <div className="gantt-progress-card">
              <div className="gantt-progress-card-title">Timeline</div>
              <div className="gantt-progress-card-value">{progress.timelineProgress.elapsedPercentage}%</div>
              <div className="gantt-progress-card-subtitle">
                {progress.timelineProgress.startDate && progress.timelineProgress.endDate
                  ? `${progress.timelineProgress.startDate} - ${progress.timelineProgress.endDate}`
                  : 'No dates set'}
              </div>
            </div>

            <div className="gantt-progress-card">
              <div className="gantt-progress-card-title">Hours</div>
              <div className="gantt-progress-card-value">
                {progress.totalActualHours}h
              </div>
              <div className="gantt-progress-card-subtitle">
                of {progress.totalEstimatedHours}h estimated
              </div>
            </div>

            <div className="gantt-progress-card">
              <div className="gantt-progress-card-title">Tasks by Status</div>
              <div className="gantt-status-summary">
                <span className="gantt-status-item">
                  <span className="gantt-status-dot todo" />{progress.tasksByStatus.todo} To Do
                </span>
                <span className="gantt-status-item">
                  <span className="gantt-status-dot in_progress" />{progress.tasksByStatus.in_progress} In Progress
                </span>
                <span className="gantt-status-item">
                  <span className="gantt-status-dot in_review" />{progress.tasksByStatus.in_review} In Review
                </span>
                <span className="gantt-status-item">
                  <span className="gantt-status-dot done" />{progress.tasksByStatus.done} Done
                </span>
                <span className="gantt-status-item">
                  <span className="gantt-status-dot blocked" />{progress.tasksByStatus.blocked} Blocked
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="gantt-chart-wrapper">
        {ganttData.phases.length === 0 ? (
          <div className="gantt-empty-state">
            <p>No phases or tasks found for this project.</p>
            <p>Add phases and tasks to see the Gantt chart.</p>
          </div>
        ) : (
          <GanttChart
            phases={ganttData.phases}
            onTaskClick={handleTaskClick}
          />
        )}
      </div>

      <div className="gantt-legend">
        <div className="gantt-legend-item">
          <span className="gantt-legend-color todo" />
          <span>To Do</span>
        </div>
        <div className="gantt-legend-item">
          <span className="gantt-legend-color in_progress" />
          <span>In Progress</span>
        </div>
        <div className="gantt-legend-item">
          <span className="gantt-legend-color in_review" />
          <span>In Review</span>
        </div>
        <div className="gantt-legend-item">
          <span className="gantt-legend-color done" />
          <span>Done</span>
        </div>
        <div className="gantt-legend-item">
          <span className="gantt-legend-color blocked" />
          <span>Blocked</span>
        </div>
      </div>
    </div>
  );
}
