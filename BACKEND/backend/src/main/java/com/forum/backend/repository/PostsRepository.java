package com.forum.backend.repository;

import com.forum.backend.models.Category;
import com.forum.backend.models.Posts;
import com.forum.backend.models.Users;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PostsRepository extends JpaRepository<Posts, Long> {

    Page<Posts> findByCategory(Category category, Pageable pageable);

    Page<Posts> findByAuthor(Users author, Pageable pageable);

    @Query("SELECT p FROM Posts p ORDER BY p.likeCount DESC, p.commentCount DESC, p.createdAt DESC")
    Page<Posts> findTrending(Pageable pageable);

    @Query("SELECT p FROM Posts p WHERE p.category = :category ORDER BY p.likeCount DESC, p.commentCount DESC")
    Page<Posts> findTrendingByCategory(Category category, Pageable pageable);

    List<Posts> findByIdIn(List<Long> ids);

    Page<Posts> findByAuthorAndIsPinnedTrue(Users author, Pageable pageable);
}
