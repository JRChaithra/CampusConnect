package com.forum.backend.service;

import com.forum.backend.models.Notification;
import com.forum.backend.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class NotificationService {

    @Autowired private NotificationRepository notificationRepository;
    @Autowired private SimpMessagingTemplate messagingTemplate;

    public void sendNotification(Long recipientId, String type,
                                  String message, Long targetPostId) {
        Notification notif = new Notification();
        notif.setRecipientId(recipientId);
        notif.setType(type);
        notif.setMessage(message);
        notif.setTargetPostId(targetPostId);
        notif.setRead(false);

        Notification saved = notificationRepository.save(notif);

        // Push via WebSocket to the user's private queue
        messagingTemplate.convertAndSendToUser(
                recipientId.toString(),
                "/queue/notifications",
                saved
        );
    }

    public Page<Notification> getNotifications(Long userId, int page, int size) {
        return notificationRepository
                .findByRecipientIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByRecipientIdAndReadFalse(userId);
    }

    public void markRead(String notifId, Long userId) {
        notificationRepository.findById(notifId).ifPresent(n -> {
            if (n.getRecipientId().equals(userId)) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
    }

    public void markAllRead(Long userId) {
        Page<Notification> page = notificationRepository
                .findByRecipientIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 1000));
        page.getContent().forEach(n -> {
            n.setRead(true);
            notificationRepository.save(n);
        });
    }
}
