package com.forum.backend.service;

import com.forum.backend.models.*;
import com.forum.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ModerationService {

    @Autowired private ReportRepository reportRepository;
    @Autowired private PostsRepository postsRepository;
    @Autowired private UsersRepository usersRepository;
    @Autowired private ActivityLogRepository activityLogRepository;

    // ── File a report ────────────────────────────────────────
    public Report fileReport(Long postId, String reason, String email) {
        Posts post = postsRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        Users reporter = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Report report = new Report();
        report.setPost(post);
        report.setReporter(reporter);
        report.setReason(reason);
        return reportRepository.save(report);
    }

    // ── Get pending reports ──────────────────────────────────
    public Page<Report> getPendingReports(int page, int size) {
        return reportRepository.findByStatus("PENDING",
                PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt")));
    }

    // ── Resolve a report ─────────────────────────────────────
    @Transactional
    public void resolveReport(Long reportId, String status, String email) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new RuntimeException("Report not found"));
        Users moderator = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        report.setStatus(status);
        reportRepository.save(report);

        // Log the action
        logAction(moderator, "RESOLVE_REPORT_" + status,
                reportId.toString(),
                "Report on post '" + report.getPost().getTitle() + "' marked as " + status);
    }

    // ── Get audit logs ───────────────────────────────────────
    public Page<ActivityLog> getAuditLogs(int page, int size) {
        return activityLogRepository.findAllByOrderByCreatedAtDesc(
                PageRequest.of(page, size));
    }

    // ── Log helper ───────────────────────────────────────────
    public void logAction(Users moderator, String action,
                           String targetId, String details) {
        ActivityLog log = new ActivityLog();
        log.setModeratorId(moderator.getId());
        log.setModeratorUsername(moderator.getUsername());
        log.setAction(action);
        log.setTargetId(targetId);
        log.setDetails(details);
        activityLogRepository.save(log);
    }

    public List<Map<String, Object>> getAllUsers() {
        return usersRepository.findAll().stream()
                .filter(u -> u.getRoles().contains("ROLE_USER") 
                        && !u.getRoles().contains("ROLE_ADMIN") 
                        && !u.getRoles().contains("ROLE_CREATOR"))
                .map(u -> Map.of(
                        "id", (Object) u.getId(),
                        "username", (Object) u.getUsername(),
                        "email", (Object) u.getEmail(),
                        "roles", (Object) u.getRoles(),
                        "createdAt", (Object) u.getCreatedAt()
                ))
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getAllCreators() {
        return usersRepository.findAll().stream()
                .filter(u -> u.getRoles().contains("ROLE_CREATOR") 
                        || u.getRoles().contains("ROLE_MODERATOR"))
                .map(u -> Map.of(
                        "id", (Object) u.getId(),
                        "username", (Object) u.getUsername(),
                        "email", (Object) u.getEmail(),
                        "roles", (Object) u.getRoles(),
                        "createdAt", (Object) u.getCreatedAt()
                ))
                .collect(Collectors.toList());
    }
}
