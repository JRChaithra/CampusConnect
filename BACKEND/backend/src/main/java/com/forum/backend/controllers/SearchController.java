package com.forum.backend.controllers;

import com.forum.backend.dto.PostResponse;
import com.forum.backend.dto.SearchResult;
import com.forum.backend.models.Posts;
import com.forum.backend.repository.PostsRepository;
import com.forum.backend.service.EmbeddingService;
import com.forum.backend.service.PostService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/search")
public class SearchController {

    @Autowired private EmbeddingService embeddingService;
    @Autowired private PostsRepository postsRepository;
    @Autowired private PostService postService;

    /**
     * GET /search?q=cloud+computing&limit=12
     * Returns semantically ranked discussion results.
     */
    @GetMapping
    @Transactional(readOnly = true)
    public List<SearchResult> semanticSearch(
            @RequestParam String q,
            @RequestParam(defaultValue = "12") int limit) {

        // Get ranked postId -> score map
        Map<Long, Double> scores = embeddingService.search(q, limit);

        if (scores.isEmpty()) {
            return Collections.emptyList();
        }

        // Fetch posts in one query
        List<Posts> posts = postsRepository.findByIdIn(new ArrayList<>(scores.keySet()));

        // Map to response and attach score
        return posts.stream()
                .map(post -> {
                    PostResponse response = postService.toResponse(post, null, false, false);
                    double score = scores.getOrDefault(post.getId(), 0.0);
                    return new SearchResult(response, score);
                })
                .sorted(Comparator.comparingDouble(SearchResult::getRelevanceScore).reversed())
                .collect(Collectors.toList());
    }
}
