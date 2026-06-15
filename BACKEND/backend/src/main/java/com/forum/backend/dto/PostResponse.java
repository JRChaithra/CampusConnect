package com.forum.backend.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class PostResponse {
    private Long id;
    private String title;
    private String content;
    private String summary;
    private Long authorId;
    private String authorName;
    private java.util.List<String> authorRoles;
    private Long categoryId;
    private String categoryName;
    private int likeCount;
    private int commentCount;
    private int viewCount;

    // Plain boolean fields — Lombok generates setPinned/setLikedByMe/setSavedByMe
    // @JsonProperty ensures the frontend receives isPinned / isLikedByMe / isSavedByMe
    @JsonProperty("isPinned")
    private boolean pinned;

    @JsonProperty("isLikedByMe")
    private boolean likedByMe;

    @JsonProperty("isSavedByMe")
    private boolean savedByMe;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
	public Long getId() {
		return id;
	}
	public void setId(Long id) {
		this.id = id;
	}
	public String getTitle() {
		return title;
	}
	public void setTitle(String title) {
		this.title = title;
	}
	public String getContent() {
		return content;
	}
	public void setContent(String content) {
		this.content = content;
	}
	public String getSummary() {
		return summary;
	}
	public void setSummary(String summary) {
		this.summary = summary;
	}
	public Long getAuthorId() {
		return authorId;
	}
	public void setAuthorId(Long authorId) {
		this.authorId = authorId;
	}
	public String getAuthorName() {
		return authorName;
	}
	public void setAuthorName(String authorName) {
		this.authorName = authorName;
	}
	public Long getCategoryId() {
		return categoryId;
	}
	public void setCategoryId(Long categoryId) {
		this.categoryId = categoryId;
	}
	public String getCategoryName() {
		return categoryName;
	}
	public void setCategoryName(String categoryName) {
		this.categoryName = categoryName;
	}
	public int getLikeCount() {
		return likeCount;
	}
	public void setLikeCount(int likeCount) {
		this.likeCount = likeCount;
	}
	public int getCommentCount() {
		return commentCount;
	}
	public void setCommentCount(int commentCount) {
		this.commentCount = commentCount;
	}
	public int getViewCount() {
		return viewCount;
	}
	public void setViewCount(int viewCount) {
		this.viewCount = viewCount;
	}
	public boolean isPinned() {
		return pinned;
	}
	public void setPinned(boolean pinned) {
		this.pinned = pinned;
	}
	public boolean isLikedByMe() {
		return likedByMe;
	}
	public void setLikedByMe(boolean likedByMe) {
		this.likedByMe = likedByMe;
	}
	public boolean isSavedByMe() {
		return savedByMe;
	}
	public void setSavedByMe(boolean savedByMe) {
		this.savedByMe = savedByMe;
	}
	public LocalDateTime getCreatedAt() {
		return createdAt;
	}
	public void setCreatedAt(LocalDateTime createdAt) {
		this.createdAt = createdAt;
	}
	public LocalDateTime getUpdatedAt() {
		return updatedAt;
	}
	public void setUpdatedAt(LocalDateTime updatedAt) {
		this.updatedAt = updatedAt;
	}
	public java.util.List<String> getAuthorRoles() {
		return authorRoles;
	}
	public void setAuthorRoles(java.util.List<String> authorRoles) {
		this.authorRoles = authorRoles;
	}
}
