package com.forum.backend.controllers;

import com.forum.backend.dto.UserResponse;
import com.forum.backend.models.Users;
import com.forum.backend.repository.PostsRepository;
import com.forum.backend.repository.UsersRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/users")
public class UserController {

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private PostsRepository postsRepository;

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        List<Users> users = usersRepository.findAll();
        List<UserResponse> response = users.stream().map(user -> {
            long postCount = postsRepository.countByAuthor(user);
            long totalLikes = postsRepository.sumLikeCountByAuthor(user);
            return new UserResponse(
                    user.getId(),
                    user.getUsername(),
                    user.getEmail(),
                    new ArrayList<>(user.getRoles()),
                    Boolean.TRUE.equals(user.getIsPrivate()),
                    user.getCreatedAt(),
                    postCount,
                    totalLikes
            );
        }).collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{userId}")
    public ResponseEntity<?> getUserProfile(@PathVariable Long userId) {
        Users user = usersRepository.findById(userId).orElse(null);
        if (user == null) {
            return ResponseEntity.notFound().build();
        }
        long postCount = postsRepository.countByAuthor(user);
        long totalLikes = postsRepository.sumLikeCountByAuthor(user);
        UserResponse response = new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                new ArrayList<>(user.getRoles()),
                Boolean.TRUE.equals(user.getIsPrivate()),
                user.getCreatedAt(),
                postCount,
                totalLikes
        );
        return ResponseEntity.ok(response);
    }
}
