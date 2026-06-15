package com.forum.backend.service;

import com.forum.backend.models.DiscussionEmbedding;
import com.forum.backend.repository.DiscussionEmbeddingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Simulates vector embeddings using TF-IDF-style word frequency vectors.
 * In production, replace generateEmbedding() with a real embedding model
 * (e.g. OpenAI text-embedding-ada-002 or a local sentence-transformers model).
 */
@Service
public class EmbeddingService {

    private static final Logger logger = LoggerFactory.getLogger(EmbeddingService.class);

    @Autowired
    private DiscussionEmbeddingRepository embeddingRepository;

    // Fixed vocabulary for simulation (covers common tech discussion terms)
    private static final List<String> VOCABULARY = Arrays.asList(
        "cloud", "computing", "database", "optimization", "sql", "nosql",
        "mongodb", "postgresql", "redis", "kafka", "microservice", "api",
        "rest", "graphql", "docker", "kubernetes", "aws", "azure", "gcp",
        "security", "authentication", "jwt", "oauth", "spring", "java",
        "python", "javascript", "react", "angular", "vue", "node",
        "performance", "scaling", "horizontal", "vertical", "load",
        "balancer", "cache", "index", "query", "transaction", "acid",
        "cap", "theorem", "consistency", "availability", "partition",
        "websocket", "stomp", "message", "queue", "event", "driven",
        "architecture", "design", "pattern", "solid", "clean", "code",
        "testing", "unit", "integration", "ci", "cd", "devops", "agile",
        "machine", "learning", "ai", "vector", "embedding", "search",
        "semantic", "nlp", "model", "training", "inference", "gpu"
    );

    public void storeEmbedding(Long postId, String title, String content) {
        try {
            DiscussionEmbedding embedding = embeddingRepository.findByPostId(postId)
                    .orElse(new DiscussionEmbedding());

            embedding.setPostId(postId);
            embedding.setTitle(title);
            embedding.setContent(content);
            embedding.setEmbedding(generateEmbedding(title + " " + content));

            embeddingRepository.save(embedding);
        } catch (Exception ex) {
            logger.warn("Skipping embedding storage for post {} because MongoDB is unavailable or failed: {}", postId, ex.toString());
        }
    }

    public void deleteEmbedding(Long postId) {
        try {
            embeddingRepository.deleteByPostId(postId);
        } catch (Exception ex) {
            logger.warn("Skipping embedding deletion for post {} because MongoDB is unavailable or failed: {}", postId, ex.toString());
        }
    }

    /**
     * Compute cosine similarity between a query and all stored embeddings.
     * Returns a map of postId -> similarity score (0.0 to 1.0).
     */
    public Map<Long, Double> search(String query, int limit) {
        try {
            List<Double> queryVec = generateEmbedding(query);
            List<DiscussionEmbedding> all = embeddingRepository.findAll();

            Map<Long, Double> scores = new HashMap<>();
            for (DiscussionEmbedding emb : all) {
                if (emb.getEmbedding() != null && !emb.getEmbedding().isEmpty()) {
                    double score = cosineSimilarity(queryVec, emb.getEmbedding());
                    if (score > 0.0) {
                        scores.put(emb.getPostId(), score);
                    }
                }
            }

            // Sort by score descending, return top N
            return scores.entrySet().stream()
                    .sorted(Map.Entry.<Long, Double>comparingByValue().reversed())
                    .limit(limit)
                    .collect(LinkedHashMap::new,
                            (m, e) -> m.put(e.getKey(), e.getValue()),
                            LinkedHashMap::putAll);
        } catch (Exception ex) {
            logger.warn("Embedding search failed because MongoDB is unavailable or failed. Returning empty results. {}", ex.toString());
            return Collections.emptyMap();
        }
    }

    // ── Private helpers ──────────────────────────────────────

    private List<Double> generateEmbedding(String text) {
        String lower = text.toLowerCase();
        String[] words = lower.split("[^a-z0-9]+");
        Map<String, Integer> freq = new HashMap<>();
        for (String w : words) {
            freq.merge(w, 1, Integer::sum);
        }

        List<Double> vector = new ArrayList<>();
        for (String term : VOCABULARY) {
            vector.add((double) freq.getOrDefault(term, 0));
        }

        return normalize(vector);
    }

    private List<Double> normalize(List<Double> vec) {
        double magnitude = Math.sqrt(vec.stream().mapToDouble(v -> v * v).sum());
        if (magnitude == 0) return vec;
        List<Double> normalized = new ArrayList<>();
        for (double v : vec) {
            normalized.add(v / magnitude);
        }
        return normalized;
    }

    private double cosineSimilarity(List<Double> a, List<Double> b) {
        if (a.size() != b.size()) return 0.0;
        double dot = 0.0;
        for (int i = 0; i < a.size(); i++) {
            dot += a.get(i) * b.get(i);
        }
        return dot; // vectors are already normalized
    }
}
