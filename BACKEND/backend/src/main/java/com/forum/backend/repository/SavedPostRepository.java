package com.forum.backend.repository;

import com.forum.backend.models.Posts;
import com.forum.backend.models.SavedPost;
import com.forum.backend.models.Users;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface SavedPostRepository extends JpaRepository<SavedPost, Long> {
    Optional<SavedPost> findByPostAndUser(Posts post, Users user);
    boolean existsByPostAndUser(Posts post, Users user);

    @Query("SELECT sp.post FROM SavedPost sp WHERE sp.user = :user")
    Page<Posts> findSavedPostsByUser(Users user, Pageable pageable);
}
