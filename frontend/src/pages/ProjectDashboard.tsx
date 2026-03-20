import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { TaskStatusPieChart, ProjectVelocityChart, BurndownChart, TeamWorkloadChart } from '../components/charts';
import { dashboardService, type ProjectAnalytics, type WorkspaceOverview } from '../services/dashboardService';
import './ProjectDashboard.css';

const ProjectDashboard: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [analytics, setAnalytics] = useState<ProjectAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!projectId) return;
      
      try {
        setLoading(true);
        const data = await dashboardService.getProjectAnalytics(projectId);
        setAnalytics(data);
      } catch (err) {
        console.error('Error fetching project analytics:', err);
        setError('Failed to load project analytics');
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [projectId]);

  const handleExport = async () => {
    if (!projectId) return;
    
    try {
      setExporting(true);
      const blob = await dashboardService.exportProject(projectId, 'csv');
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project-${projectId}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error exporting project:', err);
      setError('Failed to export project data');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="project-dashboard-page">
        <div className="dashboard-loading">
          <div className="spinner"></div>
          <p>Loading project analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="project-dashboard-page">
        <div className="dashboard-error">
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="project-dashboard-page">
        <div className="dashboard-error">
          <p>No analytics data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="project-dashboard-page">
      <div className="project-dashboard-header">
        <div className="header-content">
          <h1>Project Analytics</h1>
          <p>Detailed insights into project performance</p>
        </div>
        <button 
          className="export-button" 
          onClick={handleExport}
          disabled={exporting}
        >
          {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </div>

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
    </div>
  );
};

export default ProjectDashboard;
