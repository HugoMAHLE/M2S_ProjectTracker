import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Home.css';

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  if (isLoading) {
    return <div className="home-container">Loading...</div>;
  }
  return (
    <div className="home-container">
      <div className="home-content">
        <h1>Welcome to ProjectFlow</h1>
        <p className="home-subtitle">
          Enterprise SaaS Project Management System
        </p>
        
        <div className="home-features">
          <div className="feature-card">
            <h3>Kanban Boards</h3>
            <p>Visualize your workflow with customizable Kanban boards</p>
          </div>
          
          <div className="feature-card">
            <h3>Gantt Charts</h3>
            <p>Plan and track project timelines with Gantt views</p>
          </div>
          
          <div className="feature-card">
            <h3>Collaboration</h3>
            <p>Work together with comments, mentions, and real-time updates</p>
          </div>
          
          <div className="feature-card">
            <h3>Reporting</h3>
            <p>Get insights with comprehensive dashboards and reports</p>
          </div>
        </div>
        
        <div className="home-status">
          <div className="status-item">
            <span className="status-label">Backend Status:</span>
            <span className="status-value status-ok">Checking...</span>
          </div>
          <div className="status-item">
            <span className="status-label">API Status:</span>
            <span className="status-value status-ok">Checking...</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
