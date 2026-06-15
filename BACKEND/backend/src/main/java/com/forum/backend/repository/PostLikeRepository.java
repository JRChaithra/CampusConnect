package com.forum.backend.repository;

import com.forum.backend.models.PostLike;
import com.forum.backend.models.Posts;
import com.forum.backend.models.Users;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface PostLikeRepository extends JpaRepository<PostLike, Long> {
    Optional<PostLike> findByPostAndUser(Posts post, Users user);
    boolean existsByPostAndUser(Posts post, Users user);

    @Query("SELECT pl.post FROM PostLike pl WHERE pl.user = :user")
    Page<Posts> findLikedPostsByUser(Users user, Pageable pageable);
}
