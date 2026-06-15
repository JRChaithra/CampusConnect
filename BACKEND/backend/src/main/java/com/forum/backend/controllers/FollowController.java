package com.forum.backend.controllers;

import com.forum.backend.models.Follow;
import com.forum.backend.models.Users;
import com.forum.backend.repository.FollowRepository;
import com.forum.backend.repository.UsersRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/users")
public class FollowController {

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private FollowRepository followRepository;

    @PostMapping("/{userId}/follow")
    @Transactional
    public ResponseEntity<?> followUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal UserDetails userDetails) {
        
        if (userDetails == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        Users currentUser = usersRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        Users targetUser = usersRepository.findById(userId)
                .orElse(null);

        if (targetUser == null) {
            return ResponseEntity.notFound().build();
        }

        if (currentUser.getId().equals(targetUser.getId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "You cannot follow yourself"));
        }

        if (followRepository.existsByFollowerAndFollowing(currentUser, targetUser)) {
            return ResponseEntity.ok(Map.of("message", "Already following"));
        }

        Follow follow = new Follow(currentUser, targetUser);
        followRepository.save(follow);

        return ResponseEntity.ok(Map.of("message", "Successfully followed", "following", true));
    }

    @DeleteMapping("/{userId}/unfollow")
    @Transactional
    public ResponseEntity<?> unfollowUser(
            @PathVariable Long userId,
            @AuthenticationPrincipal UserDetails userDetails) {
        
        if (userDetails == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Unauthorized"));
        }

        Users currentUser = usersRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("Current user not found"));

        Users targetUser = usersRepository.findById(userId)
                .orElse(null);

        if (targetUser == null) {
            return ResponseEntity.notFound().build();
        }

        Optional<Follow> followOpt = followRepository.findByFollowerAndFollowing(currentUser, targetUser);
        if (followOpt.isPresent()) {
            followRepository.delete(followOpt.get());
            return ResponseEntity.ok(Map.of("message", "Successfully unfollowed", "following", false));
        }

        return ResponseEntity.ok(Map.of("message", "Not following", "following", false));
    }

    @GetMapping("/{userId}/follow-status")
    public ResponseEntity<?> getFollowStatus(
            @PathVariable Long userId,
            @AuthenticationPrincipal UserDetails userDetails) {
        
        if (userDetails == null) {
            return ResponseEntity.ok(Map.of("following", false));
        }

        Users currentUser = usersRepository.findByEmail(userDetails.getUsername()).orElse(null);
        Users targetUser = usersRepository.findById(userId).orElse(null);

        if (currentUser == null || targetUser == null) {
            return ResponseEntity.ok(Map.of("following", false));
        }

        boolean isFollowing = followRepository.existsByFollowerAndFollowing(currentUser, targetUser);
        return ResponseEntity.ok(Map.of("following", isFollowing));
    }
}
