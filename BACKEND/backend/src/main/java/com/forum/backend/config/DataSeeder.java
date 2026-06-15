package com.forum.backend.config;

import com.forum.backend.models.Category;
import com.forum.backend.models.Posts;
import com.forum.backend.models.Users;
import com.forum.backend.repository.CategoryRepository;
import com.forum.backend.repository.PostsRepository;
import com.forum.backend.repository.UsersRepository;
import com.forum.backend.service.EmbeddingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Seeds default categories, an admin user, and professional CS discussions.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    @Autowired private CategoryRepository categoryRepository;
    @Autowired private UsersRepository usersRepository;
    @Autowired private PostsRepository postsRepository;
    @Autowired private EmbeddingService embeddingService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedCategories();
        seedAdminUser();
        seedPosts();
    }

    private void seedCategories() {
        List<Category> defaults = List.of(
            makeCategory("Algorithms & Data Structures", "algorithms-ds", "Big O, sorting, searching, trees, graphs"),
            makeCategory("System Design",      "system-design",      "Scalability, microservices, load balancing, architecture patterns"),
            makeCategory("Software Architecture", "software-architecture", "Design patterns, OOP, SOLID, clean architecture"),
            makeCategory("Cloud Computing",    "cloud-computing",    "AWS, Azure, GCP, Kubernetes, Docker"),
            makeCategory("Database Design",    "database-design",    "SQL, NoSQL, indexing, query optimization"),
            makeCategory("DevOps & CI/CD",     "devops",             "Pipelines, Docker, Kubernetes, monitoring"),
            makeCategory("Web Development",    "web-development",    "React, Spring Boot, REST APIs, GraphQL"),
            makeCategory("Mobile Development", "mobile-dev",         "iOS, Android, React Native, Flutter, Swift, Kotlin"),
            makeCategory("Cybersecurity & Cryptography", "cybersecurity", "Ethical hacking, pentesting, encryption, vulnerabilities"),
            makeCategory("AI & Machine Learning", "ai-ml",           "Models, embeddings, NLP, vector search"),
            makeCategory("Operating Systems",  "operating-systems",  "Kernels, processes, threads, memory management"),
            makeCategory("Computer Networks",  "computer-networks",  "TCP/IP, HTTP, routing, DNS, load balancing"),
            makeCategory("Distributed Systems", "distributed-systems", "Consensus, replication, Paxos, Raft, event sourcing"),
            makeCategory("Programming Languages", "programming-languages", "Compilers, type systems, functional programming, Rust, Go"),
            makeCategory("Data Science & Big Data", "data-science",  "Hadoop, Spark, data pipelines, visualization"),
            makeCategory("Game Development",   "game-dev",           "Unity, Unreal Engine, shaders, physics, game design"),
            makeCategory("Embedded & IoT",     "embedded-iot",       "Microcontrollers, RTOS, firmware, sensors"),
            makeCategory("Software Testing & QA", "software-testing", "Unit testing, integration tests, TDD, CI testing"),
            makeCategory("Blockchain & Web3",  "blockchain-web3",    "Smart contracts, Ethereum, Solidity, decentralization"),
            makeCategory("UI/UX & HCI",        "ui-ux",              "Design systems, usability, wireframing, accessibility"),
            makeCategory("General Discussion", "general",            "Open topics and community questions")
        );

        int addedCount = 0;
        for (Category cat : defaults) {
            if (!categoryRepository.existsBySlug(cat.getSlug())) {
                categoryRepository.save(cat);
                addedCount++;
            }
        }
        if (addedCount > 0) {
            System.out.println("[DataSeeder] Seeded " + addedCount + " new categories.");
        }
    }

    private void seedAdminUser() {
        if (usersRepository.existsByEmail("admin@forum.com")) return;

        Users admin = new Users("admin", "admin@forum.com",
                passwordEncoder.encode("Admin@123"));
        admin.getRoles().add("ROLE_ADMIN");
        admin.getRoles().add("ROLE_CREATOR");
        usersRepository.save(admin);
        System.out.println("[DataSeeder] Admin user created - email: admin@forum.com  password: Admin@123");
    }

    private void seedPosts() {
        if (postsRepository.count() > 0) return;

        Users admin = usersRepository.findByEmail("admin@forum.com").orElse(null);
        if (admin == null) return;

        List<PostSeed> seeds = List.of(
            new PostSeed(
                "Understanding the nuances of Red-Black Tree vs AVL Tree self-balancing",
                "When selecting a self-balancing binary search tree for production systems, the choice between an AVL Tree and a Red-Black Tree comes down to lookup vs mutation frequency.\n\nAVL trees are more strictly balanced, meaning lookups are faster with a smaller constant factor because the balance factor difference is at most 1. However, this strictness requires more rotations during insertion and deletion.\n\nRed-Black trees allow a balance difference up to a factor of 2, making them slightly slower for lookups but significantly faster for insertions and deletions. This is why the Java `TreeMap` and C++ standard library `std::map` rely on Red-Black Trees.",
                "algorithms-ds"
            ),
            new PostSeed(
                "Designing a scalable WebSocket notifications cluster for 1M concurrent connections",
                "Scaling WebSockets to support millions of persistent TCP connections requires handling three bottlenecks:\n\n1. **Memory**: Each connection consumes buffer space. We must tune the OS TCP buffers and use event-driven web servers (like Netty or Node.js) to avoid thread-per-connection limits.\n\n2. **Connection tracking**: Use a Redis Pub/Sub cluster or Kafka to route messages to the specific server node holding the target client's session.\n\n3. **Load balancing**: Deploy an Nginx or HAProxy layer configured with least-connection routing and IP-hash session stickiness.",
                "system-design"
            ),
            new PostSeed(
                "How to apply the Open-Closed Principle (OCP) in complex payment integration gateways",
                "In a payment gateway supporting multiple processors (Stripe, PayPal, Adyen), adding new processors should not require modifying the core checkout engine (Open-Closed Principle).\n\nWe can achieve this by defining a `PaymentProcessor` interface with a `processPayment` method. Each provider implements this interface.\n\nUsing a Factory Pattern or Spring's dependency injection, we can resolve the correct bean dynamically at runtime. Thus, adding a new provider only requires writing a new class, not touching the core workflow logic.",
                "software-architecture"
            ),
            new PostSeed(
                "Best practices for securing secrets in Kubernetes using AWS Secrets Manager integration",
                "Storing passwords and tokens as base64-encoded environment variables in Kubernetes configurations is insecure.\n\nA better approach is using the Kubernetes External Secrets Operator (ESO) or Secret Store CSI Driver. These integrate directly with cloud KMS services (like AWS Secrets Manager or HashiCorp Vault) to mount secrets as files directly in the pod's memory space, avoiding persistence on disk or leaks in environment logs.",
                "cloud-computing"
            ),
            new PostSeed(
                "Why B-Tree indexes are preferred over Hash indexes for relational database query ranges",
                "Hash indexes offer O(1) lookup speeds, but they are limited to exact equality matches (`=`).\n\nRelational queries frequently involve range filters (`WHERE age BETWEEN 18 AND 30`), inequality operators (`>`), and order clauses (`ORDER BY`).\n\nB-Tree indexes maintain a sorted hierarchical structure, enabling binary-style traversal and range scans in O(log n). This is why databases like PostgreSQL and MySQL default to B-Tree indexes for primary keys.",
                "database-design"
            ),
            new PostSeed(
                "Optimizing Docker image build times using multi-stage builds and layer caching",
                "Slow CI/CD pipelines are often caused by bloated Docker builds.\n\nUsing multi-stage builds allows us to compile code in a heavy build container, and then copy only the compiled binary to a lightweight runtime image (e.g. `alpine` or `distroless`).\n\nAdditionally, order commands in the `Dockerfile` from least-frequently changed to most-frequently changed (e.g. `COPY package.json` and `RUN npm install` should go before `COPY src/ .`) to maximize layer caching.",
                "devops"
            ),
            new PostSeed(
                "Fine-tuning large language models using LoRA (Low-Rank Adaptation) on consumer hardware",
                "Full parameter fine-tuning of an LLM requires huge VRAM.\n\nLoRA reduces the memory footprint by freezing the pre-trained weights and inserting trainable rank decomposition matrices into the attention layers.\n\nUsing frameworks like Hugging Face's PEFT and QLoRA, developers can fine-tune 7B parameter models on a single consumer GPU (like an RTX 4090 or RTX 3090) in just a few hours.",
                "ai-ml"
            )
        );

        for (PostSeed seed : seeds) {
            Category category = categoryRepository.findBySlug(seed.categorySlug).orElse(null);
            if (category == null) continue;

            Posts post = new Posts();
            post.setTitle(seed.title);
            post.setContent(seed.content);
            post.setSummary(buildSummary(seed.content));
            post.setAuthor(admin);
            post.setCategory(category);

            Posts saved = postsRepository.save(post);
            embeddingService.storeEmbedding(saved.getId(), saved.getTitle(), saved.getContent());
        }
        System.out.println("[DataSeeder] Seeded " + seeds.size() + " default discussions.");
    }

    private String buildSummary(String content) {
        if (content == null) return "";
        String plain = content.replaceAll("```[\\s\\S]*?```", "")
                .replaceAll("[#*`>\\[\\]()]", "")
                .trim();
        return plain.length() > 200 ? plain.substring(0, 200) + "..." : plain;
    }

    private Category makeCategory(String name, String slug, String description) {
        Category c = new Category();
        c.setName(name);
        c.setSlug(slug);
        c.setDescription(description);
        return c;
    }

    private static class PostSeed {
        String title;
        String content;
        String categorySlug;

        PostSeed(String title, String content, String categorySlug) {
            this.title = title;
            this.content = content;
            this.categorySlug = categorySlug;
        }
    }
}
