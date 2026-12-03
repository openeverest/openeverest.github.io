
FROM hugomods/hugo:exts-0.147.3

WORKDIR /src
ENV HUGO_ENABLEGITINFO=false

# Copy package files first for better caching
COPY package*.json ./
RUN npm ci

# Copy the rest of the application
COPY . .

# Expose port 5000
EXPOSE 5001

# Run Hugo server
CMD ["hugo", "server", "-D", "--bind", "0.0.0.0", "--port", "5001", "--baseURL", "/", "--appendPort=false"]
