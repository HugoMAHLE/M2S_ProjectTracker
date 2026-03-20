import { useEffect, useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import type { NotificationPreferences } from '../types/notification';
import './Settings.css';

export function Settings() {
  const { preferences, fetchPreferences, updatePreferences, isLoading } = useNotifications();
  const [formData, setFormData] = useState<NotificationPreferences>({
    emailEnabled: true,
    inAppEnabled: true,
    notifyOnTaskAssigned: true,
    notifyOnTaskCompleted: true,
    notifyOnComment: true,
    notifyOnMention: true,
    notifyOnDeadline: true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    fetchPreferences();
  }, [fetchPreferences]);

  useEffect(() => {
    if (preferences) {
      setFormData(preferences);
    }
  }, [preferences]);

  const handleToggle = (key: keyof NotificationPreferences) => {
    setFormData((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage('');
    try {
      await updatePreferences(formData);
      setSaveMessage('Settings saved successfully!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch {
      setSaveMessage('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-page-header">
        <h1>Settings</h1>
      </div>

      <div className="settings-content">
        <section className="settings-section">
          <h2>Notification Preferences</h2>
          <p className="section-description">
            Configure how and when you receive notifications
          </p>

          <div className="settings-card">
            <h3>Delivery Methods</h3>
            
            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Email Notifications</span>
                <span className="setting-description">
                  Receive notifications via email
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.emailEnabled}
                  onChange={() => handleToggle('emailEnabled')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">In-App Notifications</span>
                <span className="setting-description">
                  Receive notifications within the app
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.inAppEnabled}
                  onChange={() => handleToggle('inAppEnabled')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>

          <div className="settings-card">
            <h3>Notification Types</h3>
            
            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Task Assigned</span>
                <span className="setting-description">
                  When a task is assigned to you
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.notifyOnTaskAssigned}
                  onChange={() => handleToggle('notifyOnTaskAssigned')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Task Completed</span>
                <span className="setting-description">
                  When a task you're watching is completed
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.notifyOnTaskCompleted}
                  onChange={() => handleToggle('notifyOnTaskCompleted')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">New Comments</span>
                <span className="setting-description">
                  When someone comments on your tasks
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.notifyOnComment}
                  onChange={() => handleToggle('notifyOnComment')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Mentions</span>
                <span className="setting-description">
                  When someone mentions you in a comment
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.notifyOnMention}
                  onChange={() => handleToggle('notifyOnMention')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>

            <div className="setting-item">
              <div className="setting-info">
                <span className="setting-label">Deadline Reminders</span>
                <span className="setting-description">
                  Reminders before task deadlines
                </span>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={formData.notifyOnDeadline}
                  onChange={() => handleToggle('notifyOnDeadline')}
                  disabled={isLoading}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>

          <div className="settings-actions">
            <button
              className="save-btn"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
            {saveMessage && (
              <span className={`save-message ${saveMessage.includes('Failed') ? 'error' : 'success'}`}>
                {saveMessage}
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
