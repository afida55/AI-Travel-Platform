
package com.aitravel.service;

import com.aitravel.dto.Dtos.NotificationDto;
import com.aitravel.entity.Notification;
import com.aitravel.entity.User;
import com.aitravel.exception.ApiException;
import com.aitravel.repository.NotificationRepository;
import com.aitravel.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final UserRepository users;

    public NotificationService(
            NotificationRepository notifications,
            UserRepository users
    ) {
        this.notifications = notifications;
        this.users = users;
    }

    // Create a notification for a specific user.
    @Transactional
    public void create(
            User user,
            String title,
            String message,
            String type
    ) {
        Notification notification = new Notification();

        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setRead(false);

        notifications.save(notification);
    }

    // Get all notifications belonging to the logged-in user.
    @Transactional(readOnly = true)
    public List<NotificationDto> getMyNotifications(String username) {

        User user = getUser(username);

        return notifications
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(notification -> new NotificationDto(
                        notification.getId(),
                        notification.getTitle(),
                        notification.getMessage(),
                        notification.getType(),
                        notification.isRead(),
                        notification.getCreatedAt()
                ))
                .toList();
    }

    // Count unread notifications belonging to the logged-in user.
    @Transactional(readOnly = true)
    public long getUnreadCount(String username) {

        User user = getUser(username);

        return notifications.countByUserIdAndReadFalse(user.getId());
    }

    // Mark a notification as read, but only if it belongs to this user.
    @Transactional
    public void markAsRead(String username, Long notificationId) {

        System.out.println("=== MARK NOTIFICATION AS READ ===");
        System.out.println("Username: " + username);
        System.out.println("Notification ID: " + notificationId);

        User user = getUser(username);

        Notification notification = notifications
                .findByIdAndUserId(notificationId, user.getId())
                .orElseThrow(() ->
                        new ApiException(404, "Notification not found"));

        System.out.println("Before update: " + notification.isRead());

        notification.setRead(true);

        Notification saved = notifications.saveAndFlush(notification);

        System.out.println("After update: " + saved.isRead());
        System.out.println("=== END MARK AS READ ===");
    }

    private User getUser(String username) {

        return users.findByName(username)
                .orElseThrow(() ->
                        new ApiException(401, "Unknown user"));
    }

    private NotificationDto toDto(Notification notification) {

        return new NotificationDto(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getType(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }
}
