package com.forum.backend.dto;

import lombok.Data;

@Data
public class SearchResult {
    private PostResponse post;
    private double relevanceScore;

    public SearchResult() {}

    public SearchResult(PostResponse post, double relevanceScore) {
        this.post = post;
        this.relevanceScore = relevanceScore;
    }

	public PostResponse getPost() {
		return post;
	}
	public void setPost(PostResponse post) {
		this.post = post;
	}
	public double getRelevanceScore() {
		return relevanceScore;
	}
	public void setRelevanceScore(double relevanceScore) {
		this.relevanceScore = relevanceScore;
	}
}
