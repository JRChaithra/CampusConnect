import { createSlice } from '@reduxjs/toolkit';

const postSlice = createSlice({
  name: 'posts',
  initialState: {
    discussions: [],
    trending: [],
    categories: [
      { id: 1, name: "Algorithms & Data Structures", slug: "algorithms-ds", description: "Big O, sorting, searching, trees, graphs" },
      { id: 2, name: "System Design", slug: "system-design", description: "Scalability, microservices, load balancing, architecture patterns" },
      { id: 3, name: "Software Architecture", slug: "software-architecture", description: "Design patterns, OOP, SOLID, clean architecture" },
      { id: 4, name: "Cloud Computing", slug: "cloud-computing", description: "AWS, Azure, GCP, Kubernetes, Docker" },
      { id: 5, name: "Database Design", slug: "database-design", description: "SQL, NoSQL, indexing, query optimization" },
      { id: 6, name: "DevOps & CI/CD", slug: "devops", description: "Pipelines, Docker, Kubernetes, monitoring" },
      { id: 7, name: "Web Development", slug: "web-development", description: "React, Spring Boot, REST APIs, GraphQL" },
      { id: 8, name: "Mobile Development", slug: "mobile-dev", description: "iOS, Android, React Native, Flutter, Swift, Kotlin" },
      { id: 9, name: "Cybersecurity & Cryptography", slug: "cybersecurity", description: "Ethical hacking, pentesting, encryption, vulnerabilities" },
      { id: 10, name: "AI & Machine Learning", slug: "ai-ml", description: "Models, embeddings, NLP, vector search" },
      { id: 11, name: "Operating Systems", slug: "operating-systems", description: "Kernels, processes, threads, memory management" },
      { id: 12, name: "Computer Networks", slug: "computer-networks", description: "TCP/IP, HTTP, routing, DNS, load balancing" },
      { id: 13, name: "Distributed Systems", slug: "distributed-systems", description: "Consensus, replication, Paxos, Raft, event sourcing" },
      { id: 14, name: "Programming Languages", slug: "programming-languages", description: "Compilers, type systems, functional programming, Rust, Go" },
      { id: 15, name: "Data Science & Big Data", slug: "data-science", description: "Hadoop, Spark, data pipelines, visualization" },
      { id: 16, name: "Game Development", slug: "game-dev", description: "Unity, Unreal Engine, shaders, physics, game design" },
      { id: 17, name: "Embedded & IoT", slug: "embedded-iot", description: "Microcontrollers, RTOS, firmware, sensors" },
      { id: 18, name: "Software Testing & QA", slug: "software-testing", description: "Unit testing, integration tests, TDD, CI testing" },
      { id: 19, name: "Blockchain & Web3", slug: "blockchain-web3", description: "Smart contracts, Ethereum, Solidity, decentralization" },
      { id: 20, name: "UI/UX & HCI", slug: "ui-ux", description: "Design systems, usability, wireframing, accessibility" },
      { id: 21, name: "General Discussion", slug: "general", description: "Open topics and community questions" }
    ],
    activeDiscussion: null,
    activeCommentsTree: [],
    searchResults: [],
    savedDiscussions: [],
    reports: [],
    moderationLogs: [],
    loading: false,
    commentsLoading: false,
    searchLoading: false,
    activeCategory: null,
    currentPage: 0,
    hasMore: true,
    error: null
  },
  reducers: {
    setPostsLoading: (state, action) => {
      state.loading = action.payload;
    },
    setCommentsLoading: (state, action) => {
      state.commentsLoading = action.payload;
    },
    setSearchLoading: (state, action) => {
      state.searchLoading = action.payload;
    },
    setCategories: (state, action) => {
      if (action.payload && action.payload.length > 0) {
        state.categories = action.payload;
      }
    },
    setDiscussions: (state, action) => {
      const { content, number, first } = action.payload;
      if (first || number === 0) {
        state.discussions = content;
      } else {
        // De-duplicate discussions by post ID
        const existingIds = new Set(state.discussions.map(p => p.id));
        const newPosts = content.filter(p => !existingIds.has(p.id));
        state.discussions = [...state.discussions, ...newPosts];
      }
      state.currentPage = number;
      state.hasMore = !action.payload.last;
      state.loading = false;
    },
    setTrendingDiscussions: (state, action) => {
      state.trending = action.payload;
    },
    setActiveDiscussion: (state, action) => {
      state.activeDiscussion = action.payload;
      state.loading = false;
    },
    setActiveCommentsTree: (state, action) => {
      state.activeCommentsTree = action.payload;
      state.commentsLoading = false;
    },
    addCommentToTree: (state, action) => {
      const newComment = action.payload;
      
      // Helper function to recursively append a reply to its parent
      const appendReply = (nodes) => {
        for (let node of nodes) {
          if (node.id === newComment.parentId) {
            node.children = [...(node.children || []), { ...newComment, children: [] }];
            return true;
          }
          if (node.children && node.children.length > 0) {
            if (appendReply(node.children)) return true;
          }
        }
        return false;
      };

      if (!newComment.parentId) {
        // Root comment - append to top level
        state.activeCommentsTree = [...state.activeCommentsTree, { ...newComment, children: [] }];
      } else {
        // Reply comment - append to parent deep tree
        appendReply(state.activeCommentsTree);
      }
      
      // Update comment count on active post
      if (state.activeDiscussion) {
        state.activeDiscussion.commentCount += 1;
      }
      
      // Update in posts list
      const idx = state.discussions.findIndex(p => p.id === newComment.postId);
      if (idx !== -1) {
        state.discussions[idx].commentCount += 1;
      }
    },
    toggleLikePostInStore: (state, action) => {
      const { postId, liked } = action.payload;
      
      // Update in activeDiscussion
      if (state.activeDiscussion && state.activeDiscussion.id === postId) {
        state.activeDiscussion.isLikedByMe = liked;
        state.activeDiscussion.likeCount += liked ? 1 : -1;
      }
      
      // Update in posts list
      const postIdx = state.discussions.findIndex(p => p.id === postId);
      if (postIdx !== -1) {
        state.discussions[postIdx].isLikedByMe = liked;
        state.discussions[postIdx].likeCount += liked ? 1 : -1;
      }

      // Update in saved list
      const savedIdx = state.savedDiscussions.findIndex(p => p.id === postId);
      if (savedIdx !== -1) {
        state.savedDiscussions[savedIdx].isLikedByMe = liked;
        state.savedDiscussions[savedIdx].likeCount += liked ? 1 : -1;
      }
    },
    toggleSavePostInStore: (state, action) => {
      const { postId, saved } = action.payload;
      
      if (state.activeDiscussion && state.activeDiscussion.id === postId) {
        state.activeDiscussion.isSavedByMe = saved;
      }
      
      const postIdx = state.discussions.findIndex(p => p.id === postId);
      if (postIdx !== -1) {
        state.discussions[postIdx].isSavedByMe = saved;
      }
    },
    setSearchResults: (state, action) => {
      state.searchResults = action.payload;
      state.searchLoading = false;
    },
    setSavedDiscussions: (state, action) => {
      state.savedDiscussions = action.payload;
      state.loading = false;
    },
    setReports: (state, action) => {
      state.reports = action.payload;
    },
    setModerationLogs: (state, action) => {
      state.moderationLogs = action.payload;
    },
    setActiveCategory: (state, action) => {
      state.activeCategory = action.payload;
      state.discussions = [];
      state.currentPage = 0;
      state.hasMore = true;
    },
    setPostsError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
      state.commentsLoading = false;
    }
  }
});

export const {
  setPostsLoading,
  setCommentsLoading,
  setSearchLoading,
  setCategories,
  setDiscussions,
  setTrendingDiscussions,
  setActiveDiscussion,
  setActiveCommentsTree,
  addCommentToTree,
  toggleLikePostInStore,
  toggleSavePostInStore,
  setSearchResults,
  setSavedDiscussions,
  setReports,
  setModerationLogs,
  setActiveCategory,
  setPostsError
} = postSlice.actions;

export default postSlice.reducer;
export const selectAllDiscussions = (state) => state.posts.discussions;
export const selectActiveCategory = (state) => state.posts.activeCategory;
export const selectCategories = (state) => state.posts.categories;
export const selectActiveCommentsTree = (state) => state.posts.activeCommentsTree;
export const selectSearchResults = (state) => state.posts.searchResults;
export const selectSavedDiscussions = (state) => state.posts.savedDiscussions;
