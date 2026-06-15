package com.forum.backend.controllers;

import com.forum.backend.dto.CommentRequest;
import com.forum.backend.models.Comment;
import com.forum.backend.models.Users;
import com.forum.backend.repository.UsersRepository;
import com.forum.backend.service.CommentService;
import com.forum.backend.service.NotificationService;
import com.forum.backend.service.PostService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/comments")
public class CommentController {

    @Autowired private CommentService commentService;
    @Autowired private NotificationService notificationService;
    @Autowired private PostService postService;
    @Autowired private UsersRepository usersRepository;

    // ── GET /comments/post/:postId ───────────────────────────
    @GetMapping("/post/{postId}")
    public List<Comment> getComments(@PathVariable Long postId) {
        return commentService.getCommentTree(postId);
    }

    // ── POST /comments/post/:postId ──────────────────────────
    @PostMapping("/post/{postId}")
    public ResponseEntity<?> addComment(
            @PathVariable Long postId,
            @RequestBody CommentRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            Comment comment = commentService.addComment(postId, request, userDetails.getUsername());

            // Notify post author
            var post = postService.getPost(postId, userDetails.getUsername());
            Users commenter = usersRepository.findByEmail(userDetails.getUsername()).orElse(null);

            if (commenter != null && !post.getAuthorId().equals(commenter.getId())) {
                String type = request.getParentId() != null ? "REPLY" : "COMMENT";
                String msg = request.getParentId() != null
                        ? "@" + commenter.getUsername() + " replied to a comment on: " + post.getTitle()
                        : "@" + commenter.getUsername() + " commented on your post: " + post.getTitle();
                notificationService.sendNotification(post.getAuthorId(), type, msg, postId);
            }

            return ResponseEntity.ok(comment);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── PUT /comments/:commentId ─────────────────────────────
    @PutMapping("/{commentId}")
    public ResponseEntity<?> editComment(
            @PathVariable String commentId,
            @RequestBody CommentRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            Comment updated = commentService.editComment(commentId, request, userDetails.getUsername());
            return ResponseEntity.ok(updated);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── DELETE /comments/:commentId ──────────────────────────
    @DeleteMapping("/{commentId}")
    public ResponseEntity<?> deleteComment(
            @PathVariable String commentId,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            commentService.deleteComment(commentId, userDetails.getUsername());
            return ResponseEntity.ok(Map.of("message", "Comment deleted"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
