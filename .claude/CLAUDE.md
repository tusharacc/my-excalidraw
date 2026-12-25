# Project: [PROJECT_NAME]

[Brief project description - what this project does and why it exists]

## Tech Stack

### Core Technologies
- **Language:** [e.g., TypeScript, Python, Rust, Go]
- **Framework:** [e.g., React, Next.js, FastAPI, Express]
- **Database:** [e.g., PostgreSQL, MongoDB, Redis]
- **Runtime:** [e.g., Node.js 18+, Python 3.11+]

### Build & Development Tools
- **Package Manager:** [e.g., npm, yarn, pnpm, poetry, cargo]
- **Build Tool:** [e.g., Webpack, Vite, esbuild, tsc]
- **Test Framework:** [e.g., Jest, Pytest, Vitest]
- **Linter:** [e.g., ESLint, Pylint, Clippy]
- **Formatter:** [e.g., Prettier, Black, rustfmt]

### Infrastructure & Services
- **Hosting:** [e.g., Vercel, AWS, Render]
- **Storage:** [e.g., AWS S3, Cloudinary]
- **Authentication:** [e.g., Auth0, NextAuth, custom JWT]
- **External APIs:** [e.g., Stripe, SendGrid, OpenAI]

## Project Structure

```
[project-name]/
├── src/                    # Source code
│   ├── components/        # React components (or equivalent)
│   ├── services/          # Business logic
│   ├── types/            # Type definitions
│   ├── utils/            # Utility functions
│   ├── api/              # API routes/endpoints
│   └── __tests__/        # Test files
├── public/                # Static assets
├── scripts/              # Build/deployment scripts
├── .claude/              # Claude Code configuration
│   ├── CLAUDE.md         # This file
│   ├── checkpoints/      # Session checkpoints (gitignored)
│   └── settings.json     # Local settings (gitignored)
├── start.sh              # Start script
├── package.json          # Dependencies (or equivalent)
└── README.md             # User-facing documentation
```

## Development Workflow

This project follows the **phase-based agentic workflow** defined in the machine-level CLAUDE.md:
- **Bug fixes:** Developer → QA
- **Small features:** Story Author → Developer → QA
- **Medium/Large features:** Story Author → Architect → Developer → QA

See `~/.claude/CLAUDE.md` for complete workflow details.

## Development Commands

### Starting the Application
```bash
./start.sh
# This script will:
# - Kill processes on required ports
# - Install dependencies if needed
# - Build the project
# - Start the development server
```

### Manual Commands
```bash
# Install dependencies
[npm install / pip install -r requirements.txt / cargo build]

# Run development server
[npm run dev / python main.py / cargo run]

# Run tests
[npm test / pytest / cargo test]

# Run linter
[npm run lint / pylint src/ / cargo clippy]

# Type checking
[npm run type-check / mypy src/ / cargo check]

# Build for production
[npm run build / python setup.py build / cargo build --release]
```

## Port Configuration

- **Main Application:** [port number, e.g., 3000]
- **API Server:** [port number if separate, e.g., 8080]
- **Database:** [port number if local, e.g., 5432]
- **Additional Services:** [any other ports used]

The `start.sh` script automatically detects and cleans up processes on these ports.

## Environment Variables

### Required
- `DATABASE_URL` - Database connection string
- `API_KEY` - [Service name] API key
- `SECRET_KEY` - Session/JWT secret

### Optional
- `PORT` - Override default port (default: [default port])
- `NODE_ENV` - Environment (development/production)
- `LOG_LEVEL` - Logging verbosity (debug/info/warn/error)

**Note:** Never commit `.env` files. Use `.env.example` as a template.

## Git Workflow & Branching

### Branch Naming Convention
```
feature/[feature-name]      # New features
bugfix/[issue-description]  # Bug fixes
hotfix/[urgent-fix]         # Production hotfixes
refactor/[refactor-scope]   # Code refactoring
docs/[doc-update]           # Documentation
chore/[task-description]    # Maintenance tasks
```

### Commit Message Format
```
type(scope): short description

[optional body with more details]

[optional footer with issue references]
```

**Types:**
- `feat` - New feature
- `fix` - Bug fix
- `refactor` - Code restructuring
- `test` - Test additions/updates
- `docs` - Documentation
- `chore` - Maintenance
- `perf` - Performance improvement
- `style` - Code style/formatting

**Examples:**
```
feat(auth): add JWT token refresh mechanism
fix(api): handle null values in user profile endpoint
refactor(database): extract query builders into separate module
test(users): add integration tests for user service
docs(readme): update installation instructions
```

## Testing Requirements

### Test Coverage Targets
- **Overall Coverage:** 80%+
- **New Code Coverage:** 90%+
- **Critical Paths:** 100%

### Test Types
- **Unit Tests** - Test individual functions/components
- **Integration Tests** - Test component interactions
- **E2E Tests** - Test complete user workflows (for critical paths)

### Running Tests
```bash
# Run all tests
[npm test / pytest / cargo test]

# Run tests in watch mode
[npm test -- --watch / pytest --watch]

# Run with coverage
[npm test -- --coverage / pytest --cov]

# Run specific test file
[npm test path/to/test / pytest path/to/test]
```

## Code Standards & Conventions

### General Principles
- **Readability over cleverness** - Code should be self-documenting
- **DRY (Don't Repeat Yourself)** - Extract common patterns
- **KISS (Keep It Simple)** - Prefer simple solutions
- **YAGNI (You Aren't Gonna Need It)** - Don't over-engineer

### Naming Conventions
- **Variables/Functions:** camelCase (JavaScript/TypeScript) or snake_case (Python)
- **Classes/Types:** PascalCase
- **Constants:** UPPER_SNAKE_CASE
- **Files:** kebab-case or PascalCase (for components)

### File Organization
- One component/class per file
- Colocate tests with source (or in `__tests__` directory)
- Group related files in directories
- Index files for clean imports

### Code Review Checklist
Before committing:
- [ ] Code follows project conventions
- [ ] Tests written and passing
- [ ] No console.logs or debug code
- [ ] Types/interfaces properly defined
- [ ] Error handling in place
- [ ] No security vulnerabilities
- [ ] Documentation updated if needed
- [ ] Linter passes with no errors

## Security Considerations

### Input Validation
- Validate all user inputs server-side
- Sanitize data before storage and output
- Use parameterized queries (no string concatenation)
- Validate file uploads (type, size, content)

### Authentication & Authorization
- Check authentication on all protected routes
- Verify permissions for each action
- Use secure session management
- Implement CSRF protection for forms

### Data Protection
- Never commit secrets, API keys, or credentials
- Use environment variables for sensitive config
- Hash passwords with bcrypt or Argon2
- Encrypt sensitive data at rest
- Use HTTPS for all external requests

### Dependencies
- Keep dependencies up to date
- Run security audits regularly (`npm audit`, `safety check`, etc.)
- Review dependency licenses
- Minimize dependency count

## Performance Considerations

### Build Performance
- Keep bundle size small (<500KB ideally)
- Code splitting for large applications
- Tree shaking enabled
- Minification in production

### Runtime Performance
- API response time target: <200ms for most endpoints
- Page load time target: <3 seconds
- Optimize database queries (add indexes)
- Use caching where appropriate (Redis, CDN)
- Lazy load images and components

### Monitoring
- Log errors and warnings appropriately
- Monitor application metrics (response times, error rates)
- Set up alerts for critical issues
- Use performance profiling tools when needed

## Database & Migrations

### Database Schema
[Describe schema or link to schema documentation]

### Running Migrations
```bash
# Create new migration
[npm run migrate:create name / alembic revision -m "message"]

# Run migrations
[npm run migrate / alembic upgrade head]

# Rollback migration
[npm run migrate:rollback / alembic downgrade -1]
```

### Database Best Practices
- Always use migrations for schema changes
- Never manually modify production database
- Test migrations on staging first
- Backup database before migrations
- Make migrations reversible when possible

## Deployment

### Deployment Process
1. Ensure all tests pass locally
2. Create pull request for code review
3. Merge to main after approval
4. CI/CD pipeline automatically deploys to staging
5. Verify on staging environment
6. Promote to production (manual approval or auto)

### Pre-Deployment Checklist
- [ ] All tests passing
- [ ] Linter passing
- [ ] Coverage meets target
- [ ] Security audit passing
- [ ] Environment variables configured
- [ ] Database migrations tested
- [ ] Documentation updated
- [ ] Changelog updated

### Rollback Plan
[Describe how to rollback if deployment fails]

## Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Run start.sh which handles this automatically
./start.sh

# Or manually find and kill process
lsof -ti:3000 | xargs kill -9
```

#### Dependencies Not Installing
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

#### Tests Failing Locally
```bash
# Ensure test database is set up
[commands to set up test environment]

# Clear test cache
[npm test -- --clearCache / pytest --cache-clear]
```

#### Database Connection Issues
- Check `DATABASE_URL` environment variable
- Ensure database server is running
- Verify network access/firewall settings
- Check credentials are correct

## Additional Resources

- [Link to API documentation]
- [Link to design system or UI components]
- [Link to architecture diagrams]
- [Link to deployment documentation]
- [Link to team wiki or knowledge base]

## Team & Contacts

- **Project Lead:** [Name]
- **Technical Lead:** [Name]
- **Product Owner:** [Name]
- **Team Slack Channel:** [#channel-name]
- **Issue Tracker:** [GitHub Issues / Jira / etc.]

## Notes

- This file is project-specific and overrides machine-level CLAUDE.md settings
- Keep this file updated as the project evolves
- Add any project-specific quirks, workarounds, or important context here
- Machine-level workflow configuration is in `~/.claude/CLAUDE.md`
