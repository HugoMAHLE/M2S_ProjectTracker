import React, { useEffect, useState } from 'react';
import { StatsCards, MyTasksWidget, UpcomingDeadlinesWidget, RecentActivityWidget } from '../components/dashboard';
import { dashboardService, type DashboardData } from '../services/dashboardService';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const data = await dashboardService.getDashboard();
        setDashboardData(data);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-loading">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-error">
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-error">
          <p>No data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p>Welcome back! Here's your project overview.</p>
      </div>

      <StatsCards stats={dashboardData.stats} />

      <div className="dashboard-widgets">
        <div className="dashboard-widgets-row">
          <MyTasksWidget tasks={dashboardData.myTasks} />
          <UpcomingDeadlinesWidget tasks={dashboardData.upcomingDeadlines} />
        </div>
        <div className="dashboard-widgets-row">
          <RecentActivityWidget activities={dashboardData.recentActivity} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
