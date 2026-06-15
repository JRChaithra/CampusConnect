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

    @Query("SELECT p FROM Posts p WHERE p.author.isPrivate = false OR p.author = :currentUser OR (p.author IN (SELECT f.following FROM Follow f WHERE f.follower = :currentUser) AND NOT ('ROLE_MODERATOR' MEMBER OF p.author.roles))")
    Page<Posts> findFeed(Users currentUser, Pageable pageable);

    @Query("SELECT p FROM Posts p WHERE p.category = :category AND (p.author.isPrivate = false OR p.author = :currentUser OR (p.author IN (SELECT f.following FROM Follow f WHERE f.follower = :currentUser) AND NOT ('ROLE_MODERATOR' MEMBER OF p.author.roles)))")
    Page<Posts> findFeedByCategory(Category category, Users currentUser, Pageable pageable);

    @Query("SELECT p FROM Posts p WHERE p.author.isPrivate = false OR p.author = :currentUser OR (p.author IN (SELECT f.following FROM Follow f WHERE f.follower = :currentUser) AND NOT ('ROLE_MODERATOR' MEMBER OF p.author.roles)) ORDER BY p.likeCount DESC, p.commentCount DESC, p.createdAt DESC")
    Page<Posts> findTrendingFeed(Users currentUser, Pageable pageable);

    @Query("SELECT p FROM Posts p WHERE p.category = :category AND (p.author.isPrivate = false OR p.author = :currentUser OR (p.author IN (SELECT f.following FROM Follow f WHERE f.follower = :currentUser) AND NOT ('ROLE_MODERATOR' MEMBER OF p.author.roles))) ORDER BY p.likeCount DESC, p.commentCount DESC")
    Page<Posts> findTrendingFeedByCategory(Category category, Users currentUser, Pageable pageable);


    long countByAuthor(Users author);

    @Query("SELECT COALESCE(SUM(p.likeCount), 0) FROM Posts p WHERE p.author = :author")
    long sumLikeCountByAuthor(Users author);
}
