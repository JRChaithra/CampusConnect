from datetime import datetime
from typing import Any

from pydantic import BaseModel, EmailStr, Field


class AuthRequest(BaseModel):
    username: str | None = None
    email: EmailStr
    password: str = Field(min_length=1)


class AuthResponse(BaseModel):
    token: str
    refreshToken: str
    userId: int
    username: str
    email: EmailStr
    roles: list[str]


class Category(BaseModel):
    id: int
    name: str
    slug: str
    description: str | None = None


class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: str | None = None


class PostRequest(BaseModel):
    title: str
    content: str
    categoryId: int


class PostResponse(BaseModel):
    id: int
    title: str
    content: str
    summary: str
    authorId: int
    authorName: str
    categoryId: int
    categoryName: str
    likeCount: int = 0
    commentCount: int = 0
    viewCount: int = 0
    isPinned: bool = False
    isLikedByMe: bool = False
    isSavedByMe: bool = False
    createdAt: datetime
    updatedAt: datetime


class Page(BaseModel):
    content: list[Any]
    totalElements: int
    totalPages: int
    size: int
    number: int
    first: bool
    last: bool
    empty: bool


class CommentRequest(BaseModel):
    content: str
    parentId: str | None = None


class Comment(BaseModel):
    id: str
    postId: int
    content: str
    authorId: int
    authorName: str
    parentId: str | None = None
    createdAt: datetime
    updatedAt: datetime
    replies: list["Comment"] = []


class Notification(BaseModel):
    id: str
    userId: int
    type: str
    message: str
    postId: int | None = None
    read: bool = False
    createdAt: datetime


class SearchResult(BaseModel):
    post: PostResponse
    relevanceScore: float
