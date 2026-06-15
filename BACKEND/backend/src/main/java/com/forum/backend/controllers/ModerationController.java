package com.forum.backend.controllers;

import com.forum.backend.models.ActivityLog;
import com.forum.backend.models.Report;
import com.forum.backend.service.ModerationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/moderation")
@PreAuthorize("hasAnyRole('ADMIN','CREATOR')")
public class ModerationController {

    @Autowired private ModerationService moderationService;

    // GET /moderation/reports
    @GetMapping("/reports")
    public Page<Report> getPendingReports(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return moderationService.getPendingReports(page, size);
    }

    // PUT /moderation/reports/:id?status=RESOLVED|DISMISSED
    @PutMapping("/reports/{id}")
    public ResponseEntity<?> resolveReport(
            @PathVariable Long id,
            @RequestParam String status,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            moderationService.resolveReport(id, status, userDetails.getUsername());
            return ResponseEntity.ok(Map.of("message", "Report updated to " + status));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // GET /moderation/logs
    @GetMapping("/logs")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<ActivityLog> getAuditLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return moderationService.getAuditLogs(page, size);
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(moderationService.getAllUsers());
    }

    @GetMapping("/creators")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> getAllCreators() {
        return ResponseEntity.ok(moderationService.getAllCreators());
    }
}
