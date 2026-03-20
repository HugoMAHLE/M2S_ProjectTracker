import type { Notification } from '../../types/notification';
import './NotificationItem.css';

interface NotificationItemProps {
  notification: Notification;
  onMarkAsRead: () => void;
}

const notificationIcons: Record<string, string> = {
  task_assigned: '📋',
  task_completed: '✅',
  comment: '💬',
  mention: '@',
  reminder: '⏰',
};

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export function NotificationItem({ notification, onMarkAsRead }: NotificationItemProps) {
  const icon = notificationIcons[notification.type] || '📢';

  const handleClick = () => {
    if (!notification.isRead) {
      onMarkAsRead();
    }
  };

  return (
    <li
      className={`notification-item ${notification.isRead ? 'read' : 'unread'}`}
      onClick={handleClick}
    >
      <span className="notification-icon">{icon}</span>
      <div className="notification-content">
        <p className="notification-title">{notification.title}</p>
        {notification.message && (
          <p className="notification-message">{notification.message}</p>
        )}
        <span className="notification-time">{formatTime(notification.createdAt)}</span>
      </div>
      {!notification.isRead && <span className="unread-dot" />}
    </li>
  );
}
