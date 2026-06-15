package com.forum.backend.controllers;

import com.forum.backend.dto.PostRequest;
import com.forum.backend.dto.PostResponse;
import com.forum.backend.service.ModerationService;
import com.forum.backend.service.NotificationService;
import com.forum.backend.service.PostService;
import com.forum.backend.models.Users;
import com.forum.backend.repository.UsersRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/discussions")
public class PostsController {

    @Autowired private PostService postService;
    @Autowired private NotificationService notificationService;
    @Autowired private ModerationService moderationService;
    @Autowired private UsersRepository usersRepository;

    // ── GET /discussions (feed) ──────────────────────────────
    @GetMapping
    public Page<PostResponse> getFeed(
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "latest") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {

        String email = userDetails != null ? userDetails.getUsername() : null;
        return postService.getFeed(category, sortBy, page, size, email);
    }

    // ── GET /discussions/:id ─────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<?> getPost(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            String email = userDetails != null ? userDetails.getUsername() : null;
            return ResponseEntity.ok(postService.getPost(id, email));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // ── GET /discussions/user/:userId ────────────────────────
    @GetMapping("/user/{userId}")
    public Page<PostResponse> getPostsByUser(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        String email = userDetails != null ? userDetails.getUsername() : null;
        return postService.getPostsByUser(userId, page, size, email);
    }

    @GetMapping("/user/{userId}/pinned")
    public Page<PostResponse> getPinnedPostsByUser(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        String email = userDetails != null ? userDetails.getUsername() : null;
        return postService.getPinnedPostsByUser(userId, page, size, email);
    }

    @GetMapping("/user/{userId}/saved")
    public Page<PostResponse> getSavedPostsByUser(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        String email = userDetails != null ? userDetails.getUsername() : null;
        return postService.getSavedPostsByUser(userId, page, size, email);
    }

    @GetMapping("/user/{userId}/liked")
    public Page<PostResponse> getLikedPostsByUser(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        String email = userDetails != null ? userDetails.getUsername() : null;
        return postService.getLikedPostsByUser(userId, page, size, email);
    }

    // ── GET /discussions/saved ───────────────────────────────
    @GetMapping("/saved")
    public Page<PostResponse> getSavedPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetails userDetails) {
        return postService.getSavedPosts(userDetails.getUsername(), page, size);
    }

    // ── POST /discussions ────────────────────────────────────
    @PostMapping
    public ResponseEntity<?> createPost(
            @RequestBody PostRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            PostResponse response = postService.createPost(request, userDetails.getUsername());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── PUT /discussions/:id ─────────────────────────────────
    @PutMapping("/{id}")
    public ResponseEntity<?> updatePost(
            @PathVariable Long id,
            @RequestBody PostRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            PostResponse response = postService.updatePost(id, request, userDetails.getUsername());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── DELETE /discussions/:id ──────────────────────────────
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePost(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            postService.deletePost(id, userDetails.getUsername());
            return ResponseEntity.ok(Map.of("message", "Post deleted"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── POST /discussions/:id/like ───────────────────────────
    @PostMapping("/{id}/like")
    public ResponseEntity<?> toggleLike(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            postService.toggleLike(id, userDetails.getUsername());

            // Notify post author
            PostResponse post = postService.getPost(id, userDetails.getUsername());
            Users liker = usersRepository.findByEmail(userDetails.getUsername()).orElse(null);
            if (liker != null && !post.getAuthorId().equals(liker.getId())) {
                notificationService.sendNotification(
                        post.getAuthorId(), "LIKE",
                        "@" + liker.getUsername() + " liked your post: " + post.getTitle(),
                        id);
            }

            return ResponseEntity.ok(Map.of("message", "Like toggled"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── POST /discussions/:id/save ───────────────────────────
    @PostMapping("/{id}/save")
    public ResponseEntity<?> toggleSave(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            postService.toggleSave(id, userDetails.getUsername());
            return ResponseEntity.ok(Map.of("message", "Save toggled"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── PUT /discussions/:id/pin ─────────────────────────────
    @PutMapping("/{id}/pin")
    public ResponseEntity<?> togglePin(
            @PathVariable Long id,
            @RequestParam boolean pin,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            postService.togglePin(id, pin);
            return ResponseEntity.ok(Map.of("message", "Pin updated"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    // ── POST /discussions/:id/report ─────────────────────────
    @PostMapping("/{id}/report")
    public ResponseEntity<?> reportPost(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails) {
        try {
            moderationService.fileReport(id, body.get("reason"), userDetails.getUsername());
            return ResponseEntity.ok(Map.of("message", "Report filed"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
