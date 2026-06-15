package com.forum.backend.models;

import jakarta.persistence.*;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "users")
public class Users {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_roles", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "role")
    private Set<String> roles = new HashSet<>();

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "is_private")
    private Boolean isPrivate = false;


    public Users() {
        // Default constructor required by JPA
    }

    public Users(String username, String email, String password) {
        this.username = username;
        this.email = email;
        this.password = password;
        this.roles.add("ROLE_USER");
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

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Set<String> getRoles() {
        return roles;
    }

    public void setRoles(Set<String> roles) {
        this.roles = roles;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public Boolean getIsPrivate() {
        if (roles != null) {
            if (roles.contains("ROLE_ADMIN")) {
                return false;
            }
            if (roles.contains("ROLE_MODERATOR")) {
                return true;
            }
        }
        return isPrivate;
    }

    public void setIsPrivate(Boolean isPrivate) {
        if (this.roles != null) {
            if (this.roles.contains("ROLE_ADMIN")) {
                this.isPrivate = false;
                return;
            }
            if (this.roles.contains("ROLE_MODERATOR")) {
                this.isPrivate = true;
                return;
            }
        }
        this.isPrivate = isPrivate;
    }

    @PrePersist
    @PreUpdate
    public void validatePrivacyStatus() {
        if (roles != null) {
            if (roles.contains("ROLE_ADMIN")) {
                this.isPrivate = false;
            } else if (roles.contains("ROLE_MODERATOR")) {
                this.isPrivate = true;
            }
        }
    }
}
