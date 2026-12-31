FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app

# Copy package files first for better Docker layer caching
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Ensure containerized runs default to CI/headless mode
ENV CI=true
ENV HEADLESS=true

# Default command — override in CI to run specific products/tags
CMD ["npm", "run", "test:saucedemo"]
