import { useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { NotificationItem } from '../components/notifications/NotificationItem';
import './NotificationsPage.css';

export function NotificationsPage() {
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead, 
    fetchNotifications,
    isLoading 
  } = useNotifications();

  useEffect(() => {
    fetchNotifications(1);
  }, [fetchNotifications]);

  return (
    <div className="notifications-page">
      <div className="notifications-page-header">
        <h1>Notifications</h1>
        {unreadCount > 0 && (
          <button 
            className="mark-all-read-btn"
            onClick={() => markAllAsRead()}
          >
            Mark all as read ({unreadCount})
          </button>
        )}
      </div>

      <div className="notifications-page-content">
        {isLoading ? (
          <div className="notifications-loading">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="notifications-empty">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <p>No notifications yet</p>
            <span>When you receive notifications, they'll appear here</span>
          </div>
        ) : (
          <ul className="notifications-list">
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkAsRead={() => markAsRead(notification.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
