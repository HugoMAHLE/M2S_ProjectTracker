import { useState, useEffect } from 'react';
import { activityLogService } from '../../services/activityLogService';
import type { ActivityLog } from '../../types/activity';

interface ActivityFeedProps {
  entityType: 'task' | 'phase' | 'project' | 'workspace';
  entityId: string;
  limit?: number;
}

export function ActivityFeed({ entityType, entityId, limit = 10 }: ActivityFeedProps): JSX.Element {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchActivities = async (): Promise<void> => {
      if (!entityId) return;

      setIsLoading(true);
      setError(null);
      try {
        const data = await activityLogService.getByEntity(entityType, entityId, limit);
        setActivities(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to fetch activities';
        setError(message);
        console.error('Error fetching activities:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchActivities();
  }, [entityType, entityId, limit]);

  const formatAction = (action: string): string => {
    const actionMap: Record<string, string> = {
      created: 'created',
      updated: 'updated',
      deleted: 'deleted',
      commented: 'commented on',
      assigned: 'assigned',
      status_changed: 'changed status of',
    };
    return actionMap[action] || action;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return <div className="activity-feed-loading">Loading activities...</div>;
  }

  if (error) {
    return <div className="activity-feed-error">{error}</div>;
  }

  if (activities.length === 0) {
    return <div className="activity-feed-empty">No activity yet</div>;
  }

  return (
    <div className="activity-feed">
      {activities.map((activity) => (
        <div key={activity.id} className="activity-item">
          <div className="activity-avatar">
            {activity.user?.avatarUrl ? (
              <img
                src={activity.user.avatarUrl}
                alt={activity.user.displayName || activity.user.userName}
                className="avatar-img"
              />
            ) : (
              <div className="avatar-placeholder">
                {activity.user?.userName?.charAt(0).toUpperCase() || '?'}
              </div>
            )}
          </div>
          <div className="activity-content">
            <span className="activity-author">
              {activity.user?.displayName || activity.user?.userName || 'Unknown'}
            </span>
            <span className="activity-action">{formatAction(activity.action)}</span>
            <span className="activity-entity">{entityType}</span>
            <span className="activity-time">{formatDate(activity.createdAt)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
