package com.forum.backend.repository;

import com.forum.backend.models.DiscussionEmbedding;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface DiscussionEmbeddingRepository extends MongoRepository<DiscussionEmbedding, String> {
    Optional<DiscussionEmbedding> findByPostId(Long postId);
    List<DiscussionEmbedding> findAll();
    void deleteByPostId(Long postId);
}
