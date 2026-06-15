package com.forum.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class UserResponse {
    private Long id;
    private String username;
    private String email;
    private List<String> roles;
    private Boolean isPrivate;
    private LocalDateTime createdAt;
    private Long postCount;
    private Long totalLikes;

    public UserResponse() {
    }

    public UserResponse(Long id, String username, String email, List<String> roles, Boolean isPrivate, LocalDateTime createdAt, Long postCount, Long totalLikes) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.roles = roles;
        this.isPrivate = isPrivate;
        this.createdAt = createdAt;
        this.postCount = postCount;
        this.totalLikes = totalLikes;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public List<String> getRoles() {
        return roles;
    }

    public void setRoles(List<String> roles) {
        this.roles = roles;
    }

    public Boolean getIsPrivate() {
        return isPrivate;
    }

    public void setIsPrivate(Boolean isPrivate) {
        this.isPrivate = isPrivate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Long getPostCount() {
        return postCount;
    }

    public void setPostCount(Long postCount) {
        this.postCount = postCount;
    }

    public Long getTotalLikes() {
        return totalLikes;
    }

    public void setTotalLikes(Long totalLikes) {
        this.totalLikes = totalLikes;
    }
}
