package com.forum.backend.controllers;

import com.forum.backend.models.Notification;
import com.forum.backend.models.Users;
import com.forum.backend.repository.UsersRepository;
import com.forum.backend.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    @Autowired private NotificationService notificationService;
    @Autowired private UsersRepository usersRepository;

    // GET /notifications
    @GetMapping
    public Page<Notification> getNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            @AuthenticationPrincipal UserDetails userDetails) {

        Users user = usersRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return notificationService.getNotifications(user.getId(), page, size);
    }

    // GET /notifications/unread-count
    @GetMapping("/unread-count")
    public Map<String, Long> getUnreadCount(
            @AuthenticationPrincipal UserDetails userDetails) {

        Users user = usersRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        long count = notificationService.getUnreadCount(user.getId());
        return Map.of("unreadCount", count);
    }

    // PUT /notifications/:id/read
    @PutMapping("/{id}/read")
    public ResponseEntity<?> markRead(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetails userDetails) {

        Users user = usersRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        notificationService.markRead(id, user.getId());
        return ResponseEntity.ok(Map.of("message", "Marked as read"));
    }

    // PUT /notifications/read-all
    @PutMapping("/read-all")
    public ResponseEntity<?> markAllRead(
            @AuthenticationPrincipal UserDetails userDetails) {

        Users user = usersRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));
        notificationService.markAllRead(user.getId());
        return ResponseEntity.ok(Map.of("message", "All marked as read"));
    }
}
