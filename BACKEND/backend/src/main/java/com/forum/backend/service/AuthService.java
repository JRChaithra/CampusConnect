package com.forum.backend.service;

import com.forum.backend.dto.AuthRequest;
import com.forum.backend.dto.AuthResponse;
import com.forum.backend.models.Users;
import com.forum.backend.repository.UsersRepository;
import com.forum.backend.security.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    @Autowired
    private UsersRepository usersRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    public AuthResponse register(AuthRequest request) {
        if (usersRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already in use.");
        }
        if (usersRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already taken.");
        }

        Users user = new Users(
                request.getUsername(),
                request.getEmail(),
                passwordEncoder.encode(request.getPassword())
        );
        user.setIsPrivate(request.getIsPrivate() != null ? request.getIsPrivate() : false);

        // Auto-assign roles for demo registration purposes
        String selectedRole = request.getRole();
        if (selectedRole != null && !selectedRole.trim().isEmpty()) {
            selectedRole = selectedRole.toLowerCase().trim();
            if (selectedRole.equals("admin")) {
                user.getRoles().add("ROLE_ADMIN");
                user.getRoles().add("ROLE_CREATOR");
            } else if (selectedRole.equals("creator")) {
                user.getRoles().add("ROLE_CREATOR");
            } else if (selectedRole.equals("moderator")) {
                user.getRoles().add("ROLE_MODERATOR");
            }
        } else {
            // fallback
            if (request.getEmail().toLowerCase().contains("admin")) {
                user.getRoles().add("ROLE_ADMIN");
                user.getRoles().add("ROLE_CREATOR");
            } else if (request.getEmail().toLowerCase().contains("creator")) {
                user.getRoles().add("ROLE_CREATOR");
            } else if (request.getEmail().toLowerCase().contains("moderator")) {
                user.getRoles().add("ROLE_MODERATOR");
            }
        }

        usersRepository.save(user);

        String token = jwtUtil.generateToken(user.getEmail());
        return new AuthResponse(token, token, user.getId(),
                user.getUsername(), user.getEmail(), user.getRoles(), user.getIsPrivate());
    }

    public AuthResponse login(AuthRequest request) {
        Users user = usersRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid credentials."));

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new RuntimeException("Invalid credentials.");
        }

        String token = jwtUtil.generateToken(user.getEmail());
        return new AuthResponse(token, token, user.getId(),
                user.getUsername(), user.getEmail(), user.getRoles(), user.getIsPrivate());
    }
}
