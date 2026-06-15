package com.forum.backend.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.forum.backend.dto.CommentRequest;
import com.forum.backend.models.Comment;
import com.forum.backend.models.Posts;
import com.forum.backend.models.Users;
import com.forum.backend.repository.CommentRepository;
import com.forum.backend.repository.PostsRepository;
import com.forum.backend.repository.UsersRepository;

@Service
public class CommentService {

    @Autowired private CommentRepository commentRepository;
    @Autowired private PostsRepository postsRepository;
    @Autowired private UsersRepository usersRepository;

    // ── Add comment ──────────────────────────────────────────
    public Comment addComment(Long postId, CommentRequest req, String email) {
        Posts post = postsRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Comment comment = new Comment();
        comment.setPostId(postId);
        comment.setUserId(user.getId());
        comment.setUsername(user.getUsername());
        comment.setContent(req.getContent());
        comment.setParentId(req.getParentId());

        Comment saved = commentRepository.save(comment);

        // Increment comment count on post
        post.setCommentCount(post.getCommentCount() + 1);
        postsRepository.save(post);

        saved.setUserRoles(new java.util.ArrayList<>(user.getRoles()));
        return saved;
    }

    // ── Get comment tree for a post ──────────────────────────
    public List<Comment> getCommentTree(Long postId) {
        // Fetch all root comments
        List<Comment> roots = commentRepository
                .findByPostIdAndParentIdIsNullOrderByCreatedAtAsc(postId);

        // Recursively attach children
        for (Comment root : roots) {
            attachChildren(root);
        }
        populateRolesForTree(roots);
        return roots;
    }

    private void attachChildren(Comment parent) {
        List<Comment> children = commentRepository
                .findByParentIdOrderByCreatedAtAsc(parent.getId());
        parent.setChildren(children);
        for (Comment child : children) {
            attachChildren(child);
        }
    }

    // ── Edit comment ─────────────────────────────────────────
    public Comment editComment(String commentId, CommentRequest req, String email) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!comment.getUserId().equals(user.getId())) {
            throw new RuntimeException("Not authorized to edit this comment");
        }

        comment.setContent(req.getContent());
        comment.setUpdatedAt(LocalDateTime.now());
        return commentRepository.save(comment);
    }

    // ── Delete comment ───────────────────────────────────────
    public void deleteComment(String commentId, String email) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("Comment not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean isAdmin = user.getRoles().contains("ROLE_ADMIN")
                || user.getRoles().contains("ROLE_CREATOR");

        if (!comment.getUserId().equals(user.getId()) && !isAdmin) {
            throw new RuntimeException("Not authorized to delete this comment");
        }

        // Soft delete
        comment.setDeleted(true);
        comment.setContent("[deleted]");
        commentRepository.save(comment);

        // Decrement post comment count
        postsRepository.findById(comment.getPostId()).ifPresent(post -> {
            post.setCommentCount(Math.max(0, post.getCommentCount() - 1));
            postsRepository.save(post);
        });
    }

    private void populateRolesForTree(List<Comment> comments) {
        if (comments == null || comments.isEmpty()) return;
        List<Long> userIds = new java.util.ArrayList<>();
        collectUserIds(comments, userIds);
        if (userIds.isEmpty()) return;
        List<Users> users = usersRepository.findAllById(userIds);
        java.util.Map<Long, List<String>> userRolesMap = users.stream()
                .collect(java.util.stream.Collectors.toMap(Users::getId, u -> new java.util.ArrayList<>(u.getRoles())));
        applyRolesToTree(comments, userRolesMap);
    }

    private void collectUserIds(List<Comment> comments, List<Long> userIds) {
        for (Comment c : comments) {
            if (c.getUserId() != null) {
                userIds.add(c.getUserId());
            }
            if (c.getChildren() != null && !c.getChildren().isEmpty()) {
                collectUserIds(c.getChildren(), userIds);
            }
        }
    }

    private void applyRolesToTree(List<Comment> comments, java.util.Map<Long, List<String>> rolesMap) {
        for (Comment c : comments) {
            if (c.getUserId() != null && rolesMap.containsKey(c.getUserId())) {
                c.setUserRoles(rolesMap.get(c.getUserId()));
            } else {
                c.setUserRoles(java.util.List.of("ROLE_USER"));
            }
            if (c.getChildren() != null && !c.getChildren().isEmpty()) {
                applyRolesToTree(c.getChildren(), rolesMap);
            }
        }
    }
}
