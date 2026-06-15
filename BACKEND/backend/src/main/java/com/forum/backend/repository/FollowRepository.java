package com.forum.backend.repository;

import com.forum.backend.models.Follow;
import com.forum.backend.models.Users;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FollowRepository extends JpaRepository<Follow, Long> {
    boolean existsByFollowerAndFollowing(Users follower, Users following);
    Optional<Follow> findByFollowerAndFollowing(Users follower, Users following);
    void deleteByFollowerAndFollowing(Users follower, Users following);
    long countByFollowing(Users following);
    long countByFollower(Users follower);
}
