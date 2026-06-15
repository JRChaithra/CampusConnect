package com.forum.backend.repository;

import com.forum.backend.models.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface NotificationRepository extends MongoRepository<Notification, String> {
    Page<Notification> findByRecipientIdOrderByCreatedAtDesc(Long recipientId, Pageable pageable);
    // field is "read" (not "isRead") so Spring Data derives: countByRecipientIdAndReadFalse
    long countByRecipientIdAndReadFalse(Long recipientId);
}
