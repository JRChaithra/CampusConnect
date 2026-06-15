from datetime import timedelta

from fastapi import Depends, FastAPI, Header, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware

from . import store
from .schemas import (
    AuthRequest,
    AuthResponse,
    Category,
    CategoryCreate,
    Comment,
    CommentRequest,
    Notification,
    PostRequest,
    PostResponse,
    SearchResult,
)

app = FastAPI(title="Forum FastAPI Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "http://localhost:3000",
        "http://localhost:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def current_user(authorization: str | None = Header(default=None)) -> dict:
    if not authorization:
        return store.users["admin@forum.com"]

    token = authorization.removeprefix("Bearer ").strip()
    email = token.removeprefix("dev-token:")
    return store.users.get(email, store.users["admin@forum.com"])


def auth_response(user: dict) -> AuthResponse:
    return AuthResponse(
        token=f"dev-token:{user['email']}",
        refreshToken=f"dev-refresh-token:{user['email']}",
        userId=user["id"],
        username=user["username"],
        email=user["email"],
        roles=user["roles"],
    )


@app.get("/")
def root():
    return {"name": "Forum FastAPI Backend", "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok", "service": "fastapi-backend"}


@app.post("/auth/register", response_model=AuthResponse)
def register(request: AuthRequest):
    if request.email in store.users:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"message": "Email already exists"})

    user = {
        "id": len(store.users) + 1,
        "username": request.username or request.email.split("@")[0],
        "email": str(request.email),
        "password": request.password,
        "roles": ["ROLE_USER"],
    }
    store.users[user["email"]] = user
    return auth_response(user)


@app.post("/auth/login", response_model=AuthResponse)
def login(request: AuthRequest):
    user = store.users.get(str(request.email))
    if not user or user["password"] != request.password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"message": "Invalid credentials"})
    return auth_response(user)


@app.get("/categories", response_model=list[Category])
def get_categories():
    return store.categories


@app.post("/categories", response_model=Category)
def create_category(request: CategoryCreate, user: dict = Depends(current_user)):
    if any(category.slug == request.slug for category in store.categories):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"message": "Slug already exists"})

    category = Category(id=store.next_id(store.categories), **request.model_dump())
    store.categories.append(category)
    return category


@app.delete("/categories/{category_id}")
def delete_category(category_id: int, user: dict = Depends(current_user)):
    before = len(store.categories)
    store.categories[:] = [category for category in store.categories if category.id != category_id]
    if len(store.categories) == before:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Category not found"})
    return {"message": "Category deleted"}


@app.get("/discussions")
def get_discussions(
    category: str | None = None,
    sortBy: str = "latest",
    page: int = 0,
    size: int = 10,
):
    results = store.posts
    if category:
        results = [
            post for post in results
            if post.categoryName == category or str(post.categoryId) == category
        ]
    if sortBy == "popular":
        results = sorted(results, key=lambda post: post.likeCount + post.commentCount, reverse=True)
    else:
        results = sorted(results, key=lambda post: post.createdAt, reverse=True)
    return store.make_page(results, page, size)


@app.get("/discussions/{post_id}", response_model=PostResponse)
def get_discussion(post_id: int):
    post = store.get_post(post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    post.viewCount += 1
    return post


@app.post("/discussions", response_model=PostResponse)
def create_discussion(request: PostRequest, user: dict = Depends(current_user)):
    category = store.get_category(request.categoryId)
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"message": "Category not found"})

    post = PostResponse(
        id=store.next_id(store.posts),
        title=request.title,
        content=request.content,
        summary=request.content[:180],
        authorId=user["id"],
        authorName=user["username"],
        categoryId=category.id,
        categoryName=category.name,
        createdAt=store.now(),
        updatedAt=store.now(),
    )
    store.posts.append(post)
    return post


@app.put("/discussions/{post_id}", response_model=PostResponse)
def update_discussion(post_id: int, request: PostRequest, user: dict = Depends(current_user)):
    post = store.get_post(post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    category = store.get_category(request.categoryId)
    if not category:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail={"message": "Category not found"})
    post.title = request.title
    post.content = request.content
    post.summary = request.content[:180]
    post.categoryId = category.id
    post.categoryName = category.name
    post.updatedAt = store.now()
    return post


@app.delete("/discussions/{post_id}")
def delete_discussion(post_id: int, user: dict = Depends(current_user)):
    before = len(store.posts)
    store.posts[:] = [post for post in store.posts if post.id != post_id]
    if len(store.posts) == before:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    return {"message": "Post deleted"}


@app.post("/discussions/{post_id}/like")
def toggle_like(post_id: int, user: dict = Depends(current_user)):
    post = store.get_post(post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    if post_id in store.liked_post_ids:
        store.liked_post_ids.remove(post_id)
        post.likeCount = max(post.likeCount - 1, 0)
        post.isLikedByMe = False
    else:
        store.liked_post_ids.add(post_id)
        post.likeCount += 1
        post.isLikedByMe = True
    return {"message": "Like toggled"}


@app.post("/discussions/{post_id}/save")
def toggle_save(post_id: int, user: dict = Depends(current_user)):
    post = store.get_post(post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    if post_id in store.saved_post_ids:
        store.saved_post_ids.remove(post_id)
        post.isSavedByMe = False
    else:
        store.saved_post_ids.add(post_id)
        post.isSavedByMe = True
    return {"message": "Save toggled"}


@app.put("/discussions/{post_id}/pin")
def toggle_pin(post_id: int, pin: bool = Query(...), user: dict = Depends(current_user)):
    post = store.get_post(post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    post.isPinned = pin
    return {"message": "Pin updated"}


@app.post("/discussions/{post_id}/report")
def report_post(post_id: int, body: dict, user: dict = Depends(current_user)):
    if not store.get_post(post_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    return {"message": "Report filed"}


@app.get("/discussions/user/{user_id}")
def get_posts_by_user(user_id: int, page: int = 0, size: int = 10):
    return store.make_page([post for post in store.posts if post.authorId == user_id], page, size)


@app.get("/discussions/saved")
def get_saved_posts(page: int = 0, size: int = 10, user: dict = Depends(current_user)):
    return store.make_page([post for post in store.posts if post.id in store.saved_post_ids], page, size)


@app.get("/comments/post/{post_id}", response_model=list[Comment])
def get_comments(post_id: int):
    return [comment for comment in store.comments if comment.postId == post_id and comment.parentId is None]


@app.post("/comments/post/{post_id}", response_model=Comment)
def add_comment(post_id: int, request: CommentRequest, user: dict = Depends(current_user)):
    post = store.get_post(post_id)
    if not post:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Post not found"})
    comment = Comment(
        id=store.new_comment_id(),
        postId=post_id,
        content=request.content,
        authorId=user["id"],
        authorName=user["username"],
        parentId=request.parentId,
        createdAt=store.now(),
        updatedAt=store.now(),
        replies=[],
    )
    store.comments.append(comment)
    post.commentCount += 1
    return comment


@app.put("/comments/{comment_id}", response_model=Comment)
def edit_comment(comment_id: str, request: CommentRequest, user: dict = Depends(current_user)):
    for comment in store.comments:
        if comment.id == comment_id:
            comment.content = request.content
            comment.updatedAt = store.now()
            return comment
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Comment not found"})


@app.delete("/comments/{comment_id}")
def delete_comment(comment_id: str, user: dict = Depends(current_user)):
    before = len(store.comments)
    store.comments[:] = [comment for comment in store.comments if comment.id != comment_id]
    if len(store.comments) == before:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Comment not found"})
    return {"message": "Comment deleted"}


@app.get("/notifications")
def get_notifications(page: int = 0, size: int = 15, user: dict = Depends(current_user)):
    user_notifications = [item for item in store.notifications if item.userId == user["id"]]
    return store.make_page(user_notifications, page, size)


@app.get("/notifications/unread-count")
def get_unread_count(user: dict = Depends(current_user)):
    count = sum(1 for item in store.notifications if item.userId == user["id"] and not item.read)
    return {"unreadCount": count}


@app.put("/notifications/{notification_id}/read")
def mark_read(notification_id: str, user: dict = Depends(current_user)):
    for item in store.notifications:
        if item.id == notification_id and item.userId == user["id"]:
            item.read = True
            return {"message": "Marked as read"}
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail={"message": "Notification not found"})


@app.put("/notifications/read-all")
def mark_all_read(user: dict = Depends(current_user)):
    for item in store.notifications:
        if item.userId == user["id"]:
            item.read = True
    return {"message": "All marked as read"}


@app.get("/search", response_model=list[SearchResult])
def search(q: str, limit: int = 12):
    query = q.lower()
    results: list[SearchResult] = []
    for post in store.posts:
        text = f"{post.title} {post.content} {post.categoryName}".lower()
        if query in text:
            results.append(SearchResult(post=post, relevanceScore=1.0))
    return results[:limit]


@app.get("/moderation/reports")
def get_reports():
    return store.make_page([], 0, 10)


@app.get("/moderation/logs")
def get_logs():
    return store.make_page([], 0, 10)
