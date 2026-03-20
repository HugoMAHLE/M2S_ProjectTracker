import { useNotifications } from '../../context/NotificationContext';
import { NotificationItem } from './NotificationItem';
import './NotificationDropdown.css';

interface NotificationDropdownProps {
  onViewAll?: () => void;
}

export function NotificationDropdown({ onViewAll }: NotificationDropdownProps) {
  const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading } = useNotifications();

  const recentNotifications = notifications.slice(0, 5);

  return (
    <div className="notification-dropdown">
      <div className="notification-dropdown-header">
        <h3>Notifications</h3>
        {unreadCount > 0 && (
          <button
            className="mark-all-read-btn"
            onClick={() => markAllAsRead()}
          >
            Mark all as read
          </button>
        )}
      </div>

      <div className="notification-dropdown-content">
        {isLoading ? (
          <div className="notification-loading">Loading...</div>
        ) : recentNotifications.length === 0 ? (
          <div className="notification-empty">
            <p>No notifications yet</p>
          </div>
        ) : (
          <ul className="notification-list">
            {recentNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={() => markAsRead(notification.id)}
              />
            ))}
          </ul>
        )}
      </div>

      {notifications.length > 0 && (
        <div className="notification-dropdown-footer">
          <button className="view-all-btn" onClick={onViewAll}>
            View all notifications
          </button>
        </div>
      )}
    </div>
  );
}
