# ==========================================
# Stage 1: Build React Assets using Node
# ==========================================
FROM node:18-alpine AS builder
WORKDIR /app

# Copy dependency mappings
COPY package*.json ./

# Install development & production dependencies (needed for compilation)
RUN npm ci

# Copy source code
COPY . .

# Compile optimized static bundle
RUN npm run build

# ==========================================
# Stage 2: Serve using Nginx
# ==========================================
FROM nginx:alpine

# Copy custom Nginx configuration for single page application routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
