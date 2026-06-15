from datetime import datetime, timezone
from math import ceil
from typing import Iterable
from uuid import uuid4

from .schemas import Category, Comment, Notification, Page, PostResponse


def now() -> datetime:
    return datetime.now(timezone.utc)


categories: list[Category] = [
    Category(id=1, name="Algorithms & Data Structures", slug="algorithms-ds", description="Big O, sorting, searching, trees, graphs"),
    Category(id=2, name="System Design", slug="system-design", description="Scalability, microservices, load balancing, architecture patterns"),
    Category(id=3, name="Software Architecture", slug="software-architecture", description="Design patterns, OOP, SOLID, clean architecture"),
    Category(id=4, name="Cloud Computing", slug="cloud-computing", description="AWS, Azure, GCP, Kubernetes, Docker"),
    Category(id=5, name="Database Design", slug="database-design", description="SQL, NoSQL, indexing, query optimization"),
    Category(id=6, name="DevOps & CI/CD", slug="devops", description="Pipelines, Docker, Kubernetes, monitoring"),
    Category(id=7, name="Web Development", slug="web-development", description="React, Spring Boot, REST APIs, GraphQL"),
    Category(id=8, name="Mobile Development", slug="mobile-dev", description="iOS, Android, React Native, Flutter, Swift, Kotlin"),
    Category(id=9, name="Cybersecurity & Cryptography", slug="cybersecurity", description="Ethical hacking, pentesting, encryption, vulnerabilities"),
    Category(id=10, name="AI & Machine Learning", slug="ai-ml", description="Models, embeddings, NLP, vector search"),
    Category(id=11, name="Operating Systems", slug="operating-systems", description="Kernels, processes, threads, memory management"),
    Category(id=12, name="Computer Networks", slug="computer-networks", description="TCP/IP, HTTP, routing, DNS, load balancing"),
    Category(id=13, name="Distributed Systems", slug="distributed-systems", description="Consensus, replication, Paxos, Raft, event sourcing"),
    Category(id=14, name="Programming Languages", slug="programming-languages", description="Compilers, type systems, functional programming, Rust, Go"),
    Category(id=15, name="Data Science & Big Data", slug="data-science", description="Hadoop, Spark, data pipelines, visualization"),
    Category(id=16, name="Game Development", slug="game-dev", description="Unity, Unreal Engine, shaders, physics, game design"),
    Category(id=17, name="Embedded & IoT", slug="embedded-iot", description="Microcontrollers, RTOS, firmware, sensors"),
    Category(id=18, name="Software Testing & QA", slug="software-testing", description="Unit testing, integration tests, TDD, CI testing"),
    Category(id=19, name="Blockchain & Web3", slug="blockchain-web3", description="Smart contracts, Ethereum, Solidity, decentralization"),
    Category(id=20, name="UI/UX & HCI", slug="ui-ux", description="Design systems, usability, wireframing, accessibility"),
    Category(id=21, name="General Discussion", slug="general", description="Open topics and community questions"),
]

users = {
    "admin@forum.com": {
        "id": 1,
        "username": "admin",
        "email": "admin@forum.com",
        "password": "Admin@123",
        "roles": ["ROLE_ADMIN", "ROLE_CREATOR", "ROLE_USER"],
    }
}

posts: list[PostResponse] = [
    PostResponse(
        id=1,
        title="Understanding the nuances of Red-Black Tree vs AVL Tree self-balancing",
        content="When selecting a self-balancing binary search tree for production systems, the choice between an AVL Tree and a Red-Black Tree comes down to lookup vs mutation frequency.\n\nAVL trees are more strictly balanced, meaning lookups are faster with a smaller constant factor because the balance factor difference is at most 1. However, this strictness requires more rotations during insertion and deletion.\n\nRed-Black trees allow a balance difference up to a factor of 2, making them slightly slower for lookups but significantly faster for insertions and deletions. This is why the Java `TreeMap` and C++ standard library `std::map` rely on Red-Black Trees.",
        summary="When selecting a self-balancing binary search tree for production systems, the choice between an AVL Tree and a Red-Black Tree comes down to lookup vs mutation frequency...",
        authorId=1,
        authorName="admin",
        categoryId=1,
        categoryName="Algorithms & Data Structures",
        viewCount=15,
        likeCount=4,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    ),
    PostResponse(
        id=2,
        title="Designing a scalable WebSocket notifications cluster for 1M concurrent connections",
        content="Scaling WebSockets to support millions of persistent TCP connections requires handling three bottlenecks:\n\n1. **Memory**: Each connection consumes buffer space. We must tune the OS TCP buffers and use event-driven web servers (like Netty or Node.js) to avoid thread-per-connection limits.\n\n2. **Connection tracking**: Use a Redis Pub/Sub cluster or Kafka to route messages to the specific server node holding the target client's session.\n\n3. **Load balancing**: Deploy an Nginx or HAProxy layer configured with least-connection routing and IP-hash session stickiness.",
        summary="Scaling WebSockets to support millions of persistent TCP connections requires handling three bottlenecks: Memory, Connection tracking, and Load balancing...",
        authorId=1,
        authorName="admin",
        categoryId=2,
        categoryName="System Design",
        viewCount=42,
        likeCount=8,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    ),
    PostResponse(
        id=3,
        title="How to apply the Open-Closed Principle (OCP) in complex payment integration gateways",
        content="In a payment gateway supporting multiple processors (Stripe, PayPal, Adyen), adding new processors should not require modifying the core checkout engine (Open-Closed Principle).\n\nWe can achieve this by defining a `PaymentProcessor` interface with a `processPayment` method. Each provider implements this interface.\n\nUsing a Factory Pattern or Spring's dependency injection, we can resolve the correct bean dynamically at runtime. Thus, adding a new provider only requires writing a new class, not touching the core workflow logic.",
        summary="In a payment gateway supporting multiple processors (Stripe, PayPal, Adyen), adding new processors should not require modifying the core checkout engine (Open-Closed Principle)...",
        authorId=1,
        authorName="admin",
        categoryId=3,
        categoryName="Software Architecture",
        viewCount=19,
        likeCount=3,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    ),
    PostResponse(
        id=4,
        title="Best practices for securing secrets in Kubernetes using AWS Secrets Manager integration",
        content="Storing passwords and tokens as base64-encoded environment variables in Kubernetes configurations is insecure.\n\nA better approach is using the Kubernetes External Secrets Operator (ESO) or Secret Store CSI Driver. These integrate directly with cloud KMS services (like AWS Secrets Manager or HashiCorp Vault) to mount secrets as files directly in the pod's memory space, avoiding persistence on disk or leaks in environment logs.",
        summary="Storing passwords and tokens as base64-encoded environment variables in Kubernetes configurations is insecure. A better approach is using the Kubernetes External Secrets...",
        authorId=1,
        authorName="admin",
        categoryId=4,
        categoryName="Cloud Computing",
        viewCount=25,
        likeCount=6,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    ),
    PostResponse(
        id=5,
        title="Why B-Tree indexes are preferred over Hash indexes for relational database query ranges",
        content="Hash indexes offer O(1) lookup speeds, but they are limited to exact equality matches (`=`).\n\nRelational queries frequently involve range filters (`WHERE age BETWEEN 18 AND 30`), inequality operators (`>`), and order clauses (`ORDER BY`).\n\nB-Tree indexes maintain a sorted hierarchical structure, enabling binary-style traversal and range scans in O(log n). This is why databases like PostgreSQL and MySQL default to B-Tree indexes for primary keys.",
        summary="Hash indexes offer O(1) lookup speeds, but they are limited to exact equality matches. Relational queries frequently involve range filters, inequality operators, and order...",
        authorId=1,
        authorName="admin",
        categoryId=5,
        categoryName="Database Design",
        viewCount=31,
        likeCount=5,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    ),
    PostResponse(
        id=6,
        title="Optimizing Docker image build times using multi-stage builds and layer caching",
        content="Slow CI/CD pipelines are often caused by bloated Docker builds.\n\nUsing multi-stage builds allows us to compile code in a heavy build container, and then copy only the compiled binary to a lightweight runtime image (e.g. `alpine` or `distroless`).\n\nAdditionally, order commands in the `Dockerfile` from least-frequently changed to most-frequently changed (e.g. `COPY package.json` and `RUN npm install` should go before `COPY src/ .`) to maximize layer caching.",
        summary="Slow CI/CD pipelines are often caused by bloated Docker builds. Using multi-stage builds allows us to compile code in a heavy build container, and then copy only the compiled...",
        authorId=1,
        authorName="admin",
        categoryId=6,
        categoryName="DevOps & CI/CD",
        viewCount=28,
        likeCount=4,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    ),
    PostResponse(
        id=7,
        title="Fine-tuning large language models using LoRA (Low-Rank Adaptation) on consumer hardware",
        content="Full parameter fine-tuning of an LLM requires huge VRAM.\n\nLoRA reduces the memory footprint by freezing the pre-trained weights and inserting trainable rank decomposition matrices into the attention layers.\n\nUsing frameworks like Hugging Face's PEFT and QLoRA, developers can fine-tune 7B parameter models on a single consumer GPU (like an RTX 4090 or RTX 3090) in just a few hours.",
        summary="Full parameter fine-tuning of an LLM requires huge VRAM. LoRA reduces the memory footprint by freezing the pre-trained weights and inserting trainable rank decomposition...",
        authorId=1,
        authorName="admin",
        categoryId=10,
        categoryName="AI & Machine Learning",
        viewCount=37,
        likeCount=7,
        commentCount=0,
        createdAt=now(),
        updatedAt=now(),
    )
]

comments: list[Comment] = []
notifications: list[Notification] = []
liked_post_ids: set[int] = set()
saved_post_ids: set[int] = set()


def get_category(category_id: int) -> Category | None:
    return next((category for category in categories if category.id == category_id), None)


def get_post(post_id: int) -> PostResponse | None:
    return next((post for post in posts if post.id == post_id), None)


def make_page(items: Iterable, page: int, size: int) -> Page:
    all_items = list(items)
    start = page * size
    end = start + size
    content = all_items[start:end]
    total_pages = ceil(len(all_items) / size) if size else 1
    return Page(
        content=content,
        totalElements=len(all_items),
        totalPages=total_pages,
        size=size,
        number=page,
        first=page == 0,
        last=page >= max(total_pages - 1, 0),
        empty=len(content) == 0,
    )


def next_id(items: list) -> int:
    return max((item.id for item in items), default=0) + 1


def new_comment_id() -> str:
    return str(uuid4())
