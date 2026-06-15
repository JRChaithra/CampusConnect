package com.forum.backend.service;

import com.forum.backend.dto.PostRequest;
import com.forum.backend.dto.PostResponse;
import com.forum.backend.models.*;
import com.forum.backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PostService {

    @Autowired private PostsRepository postsRepository;
    @Autowired private UsersRepository usersRepository;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private PostLikeRepository postLikeRepository;
    @Autowired private SavedPostRepository savedPostRepository;
    @Autowired private EmbeddingService embeddingService;
    @Autowired private FollowRepository followRepository;

    // ── Create ──────────────────────────────────────────────
    @Transactional
    public PostResponse createPost(PostRequest req, String email) {
        Users author = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Category category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new RuntimeException("Category not found"));

        Posts post = new Posts();
        post.setTitle(req.getTitle());
        post.setContent(req.getContent());
        post.setSummary(buildSummary(req.getContent()));
        post.setAuthor(author);
        post.setCategory(category);

        Posts saved = postsRepository.save(post);

        // Store embedding for semantic search
        embeddingService.storeEmbedding(saved.getId(), saved.getTitle(), saved.getContent());

        return toResponse(saved, author, false, false);
    }

    // ── Read (feed) ──────────────────────────────────────────
    @Transactional(readOnly = true)
    public Page<PostResponse> getFeed(String categorySlug, String sortBy,
                                      int page, int size, String email) {
        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.DESC, "createdAt"));

        Users currentUser = email != null
                ? usersRepository.findByEmail(email).orElse(null) : null;

        Page<Posts> posts;

        if (categorySlug != null && !categorySlug.isBlank()) {
            Category cat = categoryRepository.findBySlug(categorySlug)
                    .orElseThrow(() -> new RuntimeException("Category not found"));
            if ("trending".equalsIgnoreCase(sortBy)) {
                posts = postsRepository.findTrendingFeedByCategory(cat, currentUser,
                        PageRequest.of(page, size));
            } else {
                posts = postsRepository.findFeedByCategory(cat, currentUser, pageable);
            }
        } else {
            if ("trending".equalsIgnoreCase(sortBy)) {
                posts = postsRepository.findTrendingFeed(currentUser, PageRequest.of(page, size));
            } else {
                posts = postsRepository.findFeed(currentUser, pageable);
            }
        }

        return posts.map(p -> toResponse(p, currentUser,
                isLiked(p, currentUser), isSaved(p, currentUser)));
    }

    // ── Read (single) ────────────────────────────────────────
    @Transactional
    public PostResponse getPost(Long id, String email) {
        Posts post = postsRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Post not found"));

        checkProfileAccess(post.getAuthor(), email);

        // Increment view count
        post.setViewCount(post.getViewCount() + 1);
        postsRepository.save(post);

        Users currentUser = email != null
                ? usersRepository.findByEmail(email).orElse(null) : null;

        return toResponse(post, currentUser,
                isLiked(post, currentUser), isSaved(post, currentUser));
    }

    // ── Read (by user) ───────────────────────────────────────
    @Transactional(readOnly = true)
    public Page<PostResponse> getPostsByUser(Long userId, int page, int size, String currentEmail) {
        Users author = usersRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        checkProfileAccess(author, currentEmail);

        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.DESC, "createdAt"));
        
        Users currentUser = currentEmail != null
                ? usersRepository.findByEmail(currentEmail).orElse(null) : null;

        return postsRepository.findByAuthor(author, pageable)
                .map(p -> toResponse(p, currentUser, isLiked(p, currentUser), isSaved(p, currentUser)));
    }

    @Transactional(readOnly = true)
    public Page<PostResponse> getPinnedPostsByUser(Long userId, int page, int size, String currentEmail) {
        Users author = usersRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        checkProfileAccess(author, currentEmail);

        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.DESC, "createdAt"));

        Users currentUser = currentEmail != null
                ? usersRepository.findByEmail(currentEmail).orElse(null) : null;

        return postsRepository.findByAuthorAndIsPinnedTrue(author, pageable)
                .map(p -> toResponse(p, currentUser, isLiked(p, currentUser), isSaved(p, currentUser)));
    }

    @Transactional(readOnly = true)
    public Page<PostResponse> getSavedPostsByUser(Long userId, int page, int size, String currentEmail) {
        Users user = usersRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        checkProfileAccess(user, currentEmail);

        Pageable pageable = PageRequest.of(page, size);

        Users currentUser = currentEmail != null
                ? usersRepository.findByEmail(currentEmail).orElse(null) : null;

        return savedPostRepository.findSavedPostsByUser(user, pageable)
                .map(p -> toResponse(p, currentUser, isLiked(p, currentUser), true));
    }

    @Transactional(readOnly = true)
    public Page<PostResponse> getLikedPostsByUser(Long userId, int page, int size, String currentEmail) {
        Users user = usersRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        checkProfileAccess(user, currentEmail);

        Pageable pageable = PageRequest.of(page, size);

        Users currentUser = currentEmail != null
                ? usersRepository.findByEmail(currentEmail).orElse(null) : null;

        return postLikeRepository.findLikedPostsByUser(user, pageable)
                .map(p -> toResponse(p, currentUser, true, isSaved(p, currentUser)));
    }

    private void checkProfileAccess(Users author, String currentEmail) {
        if (Boolean.TRUE.equals(author.getIsPrivate())) {
            Users currentUser = currentEmail != null
                    ? usersRepository.findByEmail(currentEmail).orElse(null) : null;
            boolean isOwner = currentUser != null && currentUser.getId().equals(author.getId());
            boolean isAdmin = currentUser != null && currentUser.getRoles().contains("ROLE_ADMIN");
            boolean isFollower = currentUser != null && followRepository.existsByFollowerAndFollowing(currentUser, author);
            boolean isModerator = author.getRoles().contains("ROLE_MODERATOR");
            if (!isOwner && !isAdmin && (!isFollower || isModerator)) {
                throw new RuntimeException("This profile is private.");
            }
        }
    }


    // ── Update ───────────────────────────────────────────────
    @Transactional
    public PostResponse updatePost(Long id, PostRequest req, String email) {
        Posts post = postsRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!post.getAuthor().getId().equals(user.getId())) {
            throw new RuntimeException("Not authorized to edit this post");
        }

        post.setTitle(req.getTitle());
        post.setContent(req.getContent());
        post.setSummary(buildSummary(req.getContent()));
        post.setUpdatedAt(LocalDateTime.now());

        if (req.getCategoryId() != null) {
            Category cat = categoryRepository.findById(req.getCategoryId())
                    .orElseThrow(() -> new RuntimeException("Category not found"));
            post.setCategory(cat);
        }

        Posts saved = postsRepository.save(post);
        embeddingService.storeEmbedding(saved.getId(), saved.getTitle(), saved.getContent());

        return toResponse(saved, user, isLiked(saved, user), isSaved(saved, user));
    }

    // ── Delete ───────────────────────────────────────────────
    @Transactional
    public void deletePost(Long id, String email) {
        Posts post = postsRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        boolean isAdmin = user.getRoles().contains("ROLE_ADMIN");

        if (!post.getAuthor().getId().equals(user.getId()) && !isAdmin) {
            throw new RuntimeException("Not authorized to delete this post");
        }

        embeddingService.deleteEmbedding(id);
        postsRepository.delete(post);
    }

    // ── Like toggle ──────────────────────────────────────────
    @Transactional
    public void toggleLike(Long postId, String email) {
        Posts post = postsRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        postLikeRepository.findByPostAndUser(post, user).ifPresentOrElse(
                like -> {
                    postLikeRepository.delete(like);
                    post.setLikeCount(Math.max(0, post.getLikeCount() - 1));
                },
                () -> {
                    postLikeRepository.save(new PostLike(post, user));
                    post.setLikeCount(post.getLikeCount() + 1);
                }
        );
        postsRepository.save(post);
    }

    // ── Save toggle ──────────────────────────────────────────
    @Transactional
    public void toggleSave(Long postId, String email) {
        Posts post = postsRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        savedPostRepository.findByPostAndUser(post, user).ifPresentOrElse(
                savedPostRepository::delete,
                () -> savedPostRepository.save(new SavedPost(post, user))
        );
    }

    // ── Pin toggle ───────────────────────────────────────────
    @Transactional
    public void togglePin(Long postId, boolean pin) {
        Posts post = postsRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("Post not found"));
        post.setPinned(pin);
        postsRepository.save(post);
    }

    // ── Saved posts ──────────────────────────────────────────
    @Transactional(readOnly = true)
    public Page<PostResponse> getSavedPosts(String email, int page, int size) {
        Users user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Pageable pageable = PageRequest.of(page, size);
        return savedPostRepository.findSavedPostsByUser(user, pageable)
                .map(p -> toResponse(p, user, isLiked(p, user), true));
    }

    // ── Helpers ──────────────────────────────────────────────
    private boolean isLiked(Posts post, Users user) {
        if (user == null) return false;
        return postLikeRepository.existsByPostAndUser(post, user);
    }

    private boolean isSaved(Posts post, Users user) {
        if (user == null) return false;
        return savedPostRepository.existsByPostAndUser(post, user);
    }

    public PostResponse toResponse(Posts post, Users currentUser,
                                    boolean liked, boolean saved) {
        PostResponse r = new PostResponse();
        r.setId(post.getId());
        r.setTitle(post.getTitle());
        r.setContent(post.getContent());
        r.setSummary(post.getSummary());
        r.setAuthorId(post.getAuthor().getId());
        r.setAuthorName(post.getAuthor().getUsername());
        r.setAuthorRoles(new java.util.ArrayList<>(post.getAuthor().getRoles()));
        r.setCategoryId(post.getCategory() != null ? post.getCategory().getId() : null);
        r.setCategoryName(post.getCategory() != null ? post.getCategory().getName() : "General");
        r.setLikeCount(post.getLikeCount());
        r.setCommentCount(post.getCommentCount());
        r.setViewCount(post.getViewCount());
        r.setPinned(post.isPinned());
        r.setLikedByMe(liked);
        r.setSavedByMe(saved);
        r.setCreatedAt(post.getCreatedAt());
        r.setUpdatedAt(post.getUpdatedAt());
        return r;
    }

    private String buildSummary(String content) {
        if (content == null) return "";
        String plain = content.replaceAll("```[\\s\\S]*?```", "")
                .replaceAll("[#*`>\\[\\]()]", "")
                .trim();
        return plain.length() > 200 ? plain.substring(0, 200) + "..." : plain;
    }
}
