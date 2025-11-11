# Chat Application

## Tech Stack

### Backend
- **NestJS**: Modern TypeScript framework
- **Kysely**: Type-safe SQL query builder
- **PostgreSQL**: Primary database
- **Redis**: Session storage
- **Socket.io**: Real-time communication

### Monitoring
- **Prometheus**: Metrics collection
- **Grafana**: Metrics visualization
- **Loki**: Centralized log aggregation
- **Winston**: Application logging

### Infrastructure
- **Docker**: Containerization
- **Docker Compose**: Multi-container orchestration

## Quick Start

### Prerequisites
- Node.js >= 22
- pnpm
- Docker & Docker Compose

### Local Development

1. **Install dependencies**
   ```bash
   pnpm install
   ```

2. **Start infrastructure services**
   ```bash
   docker compose up postgres redis -d
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Run database migrations**
   ```bash
   pnpm run setup:db
   ```

5. **Start the development server**
   ```bash
   pnpm run start:dev
   ```

The application will be available at http://localhost:3000

### Docker Deployment

Run the entire stack with a single command:

```bash
docker-compose up -d
```

This starts:
- Chat application (http://localhost:3000)
- PostgreSQL database
- Redis
- Prometheus (http://localhost:9090)
- Grafana (http://localhost:3001)
- Loki (http://localhost:3100)

## API Documentation

- Swagger (http://localhost:3000/doc)

## Project Structure

```
src/
├── authentication/     # User authentication & authorization
├── configuration/      # Environment configuration
├── conversation/       # Conversation management
├── database/          # Database setup & migrations
├── logger/            # Loki logging service
├── message/           # Message handling
├── messaging/         # WebSocket gateway
├── metrics/           # Prometheus metrics module
└── shared/            # Shared utilities & decorators
```

## Testing

The project includes comprehensive test coverage:

- **Unit tests**: Located alongside source files (`*.spec.ts`)
- **E2E tests**: Located in `/test` directory

Run tests with:
```bash
pnpm test           # Unit tests
pnpm test:e2e       # End-to-end tests
```

## Contributing

This is a demonstration project. For production use, consider:
- Adding authentication rate limiting
- Implementing proper error monitoring (Sentry, etc.)
- Adding API rate limiting
- Configuring log retention and rotation policies
- Setting up CI/CD pipelines
