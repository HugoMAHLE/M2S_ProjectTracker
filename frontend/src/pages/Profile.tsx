import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { authApi } from '../services/api';
import type { User } from '../types/auth';
import './Profile.css';

export function Profile(): JSX.Element {
  const navigate = useNavigate();
  const { user, logout, refreshUser } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await authApi.getProfile();
        setProfile(data);
      } catch {
        // Handle error
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  const handleLogout = async (): Promise<void> => {
    await logout();
    navigate('/login');
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getRoleDisplayName = (role: string): string => {
    const roleNames: Record<string, string> = {
      admin: 'Administrator',
      manager: 'Manager',
      member: 'Member',
      viewer: 'Viewer',
    };
    return roleNames[role] || role;
  };

  if (isLoading) {
    return (
      <div className="profile-page">
        <div className="loading-container">
          <div className="loading-spinner" />
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  const displayUser = profile || user;

  if (!displayUser) {
    return (
      <div className="profile-page">
        <div className="error-container">
          <p>Unable to load profile</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        <div className="profile-header">
          <div className="avatar">
            {displayUser.firstName[0]}
            {displayUser.lastName[0]}
          </div>
          <h1>
            {displayUser.firstName} {displayUser.lastName}
          </h1>
          <p className="email">{displayUser.email}</p>
          <span className={`role-badge role-${displayUser.role}`}>
            {getRoleDisplayName(displayUser.role)}
          </span>
        </div>

        <div className="profile-content">
          <div className="profile-section">
            <h2>Account Information</h2>
            <div className="info-grid">
              <div className="info-item">
                <label>Email</label>
                <p>{displayUser.email}</p>
              </div>
              <div className="info-item">
                <label>Role</label>
                <p>{getRoleDisplayName(displayUser.role)}</p>
              </div>
              <div className="info-item">
                <label>Status</label>
                <p className={displayUser.isActive ? 'status-active' : 'status-inactive'}>
                  {displayUser.isActive ? 'Active' : 'Inactive'}
                </p>
              </div>
              <div className="info-item">
                <label>Member Since</label>
                <p>{formatDate(displayUser.createdAt)}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-actions">
          <button className="logout-button" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
