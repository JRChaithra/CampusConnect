package com.forum.backend.dto;

import lombok.Data;

@Data
public class CommentRequest {
    private String content;
    private String parentId;
	public String getContent() {
		return content;
	}
	public void setContent(String content) {
		this.content = content;
	}
	public String getParentId() {
		return parentId;
	}
	public void setParentId(String parentId) {
		this.parentId = parentId;
	}
}
