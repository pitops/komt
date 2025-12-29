# Gita CLI - AI-Powered Git Commit Tool

**Design Document**
Date: 2025-12-29
Status: Approved

## Overview

Gita is an AI-powered CLI tool that analyzes git changes and automatically generates conventional commit messages. It supports two modes: simple mode (single commit) and compose mode (intelligent multi-commit grouping).

## Key Features

- ✅ AI-powered semantic analysis of code changes
- ✅ Conventional Commits format (type, scope, description)
- ✅ Two modes: simple (default) and compose
- ✅ Support for Claude, OpenAI, and Gemini via AI SDK
- ✅ Automatic chunking for large changesets
- ✅ Interactive preview with $EDITOR integration
- ✅ Multiple installation methods (npm, bun, Homebrew, binaries)
- ✅ Built with TypeScript + Bun

## Operating Modes

### Mode 1: Simple Mode (Default)

**Command:** `gita commit`

Analyzes all changes and generates ONE commit message.

**Flow:**
1. Read all staged changes (or --all for unstaged too)
2. Send to AI: "Create ONE conventional commit message"
3. Show preview with type, scope, title, body
4. User accepts, edits, or cancels
5. Create single commit

**Use case:** Daily commits, straightforward changes

### Mode 2: Compose Mode

**Command:** `gita commit --compose` (or `-c`)

Intelligently groups changes into multiple logical commits.

**Flow:**
1. Read all changes
2. Send to AI: "Group into multiple logical commits"
3. Show preview of ALL proposed commits
4. User reviews each interactively
5. Create multiple commits with proper staging

**Use case:** Cleaning up large changesets, feature branches

## Architecture

### High-Level Components

```
┌─────────────────────────────────────────────────┐
│              CLI Layer                          │
│  (Commands, Flags, Progress Display)            │
└────────────────┬────────────────────────────────┘
                 │
┌────────────────▼────────────────────────────────┐
│           Core Orchestrator                     │
│  (Mode selection, Flow control)                 │
└───┬──────────────────┬─────────────────┬────────┘
    │                  │                 │
┌───▼──────┐  ┌────────▼─────┐  ┌───────▼────────┐
│   Git    │  │  AI Provider │  │   Grouping     │
│  Layer   │  │    Layer     │  │    Engine      │
└──────────┘  └──────────────┘  └────────────────┘
```

### Git Layer

- Read git status (staged/unstaged files)
- Collect diffs for changed files
- Stage files selectively (compose mode)
- Create commits with messages

### AI Provider Layer

Uses Vercel AI SDK with three providers:
- **Claude** (Anthropic) - default
- **OpenAI** (GPT-4)
- **Gemini** (Google)

Retry logic: 3 attempts with exponential backoff (1s, 2s, 4s)

### Grouping Engine

**Simple Mode:**
- Analyze all changes together
- Generate single commit message

**Compose Mode:**
- Estimate total diff size
- If too large → chunk by directory/file type
- Analyze each chunk separately
- Merge results into unified commit list

## AI Prompts

### Simple Mode Prompt

```
You are analyzing git changes to create ONE conventional commit message.

Changed files and diffs:
[diffs here]

Create a single commit following Conventional Commits format:
- Type: feat/fix/docs/style/refactor/test/chore
- Scope: optional, only if changes focus on one area
- Title: concise description (50 chars max)
- Body: detailed bullets if complex (multiple changes or 5+ files)

Return JSON:
{
  "type": "feat|fix|docs|...",
  "scope": "optional-scope-or-null",
  "title": "description",
  "body": "optional detailed description"
}
```

### Compose Mode Prompt

```
You are analyzing git changes to create multiple logical commits
following Conventional Commits.

Changed files and diffs:
[diffs here]

Group these changes into logical commits. Each commit should represent
one cohesive change or feature.

Rules:
- Smart scope inference (if focused on one area)
- Detailed body for complex commits (5+ files, architectural changes)
- Simple title only for simple changes

Return JSON array:
[{
  "type": "feat|fix|docs|...",
  "scope": "optional-scope-or-null",
  "title": "description",
  "body": "optional detailed description",
  "files": ["path/to/file1.ts", "path/to/file2.ts"]
}]
```

## CLI Interface

### Commands

```bash
# Simple mode (default)
gita commit                    # Generate single commit for staged changes
gita commit --all              # Include unstaged changes
gita commit --dry-run          # Preview without committing
gita commit --auto             # Skip preview, auto-commit

# Compose mode
gita commit --compose          # Multi-commit grouping
gita commit -c --all           # Compose mode with all changes

# Configuration
gita config                    # Interactive config setup
gita config --show             # Display current config
gita config --set provider=claude
gita config --test             # Test API connection

# Utility
gita --version
gita --help
```

### Flags

| Flag | Short | Description |
|------|-------|-------------|
| `--all` | `-a` | Include unstaged changes |
| `--compose` | `-c` | Enable multi-commit mode |
| `--dry-run` | `-d` | Show preview without committing |
| `--auto` | | Skip interactive preview |
| `--verbose` | `-v` | Show detailed progress |
| `--provider <name>` | | Override AI provider |

## Configuration

### Location

Global config: `~/.gita/config.json` (chmod 600)

### Format

```json
{
  "provider": "claude",
  "providers": {
    "claude": {
      "apiKey": "sk-ant-...",
      "model": "claude-sonnet-4-5"
    },
    "openai": {
      "apiKey": "sk-...",
      "model": "gpt-4"
    },
    "gemini": {
      "apiKey": "...",
      "model": "gemini-2.0-flash-exp"
    }
  }
}
```

### Environment Variables

Override config with env vars:
- `GITA_PROVIDER` - Provider name
- `GITA_API_KEY` - Generic API key
- `GITA_CLAUDE_API_KEY` - Claude-specific
- `GITA_OPENAI_API_KEY` - OpenAI-specific
- `GITA_GEMINI_API_KEY` - Gemini-specific

### First Run Experience

1. Detect missing config
2. Prompt: "Which AI provider? (claude/openai/gemini)"
3. Prompt for API key
4. Test connection
5. Save to `~/.gita/config.json` (chmod 600)
6. Proceed with commit

## User Flows

### Simple Mode Flow

```
$ gita commit

Analyzing changes...
├─ Reading git status... ✓
├─ Collecting diffs for 6 files... ✓
└─ Analyzing with Claude... ✓

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
feat(auth): implement JWT authentication

- Add JWT token generation and validation
- Implement password hashing with bcrypt
- Add authentication middleware
- Include tests and documentation

Files: 6 changed files
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[A]ccept, [e]dit, [c]ancel > a

✓ Created commit: feat(auth): implement JWT authentication
```

### Compose Mode Flow

```
$ gita commit --compose

Analyzing changes...
├─ Found 47 changed files
├─ Splitting into 3 chunks... ✓
├─ Analyzing chunk 1/3 (auth module)... ✓
├─ Analyzing chunk 2/3 (api endpoints)... ✓
└─ Analyzing chunk 3/3 (tests & docs)... ✓

✓ Analysis complete - 3 commits proposed

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[1/3] feat(auth): implement JWT authentication

- Add JWT token generation and validation
- Implement password hashing with bcrypt
- Add authentication middleware

Files: src/auth/jwt.ts, src/auth/middleware.ts,
       src/utils/password.ts (3 files)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[2/3] test(auth): add authentication tests

Files: tests/auth.test.ts (1 file)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[3/3] docs: update API documentation

Files: README.md, docs/api.md (2 files)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Options: [A]ccept all, [e]dit, [s]kip, [q]uit > A

✓ Created: feat(auth): implement JWT authentication
✓ Created: test(auth): add authentication tests
✓ Created: docs: update API documentation

Done! 3 commits created.
```

## Large Changeset Handling

### Token Estimation

- Estimate: ~4 chars per token
- Reserve: 50% diff, 30% response, 20% buffer
- If estimated > limit → trigger chunking

### Chunking Algorithm

1. Group files by directory structure
2. Calculate size of each group
3. If still too large, split by file type:
   - Implementation files (.ts, .js)
   - Tests (.test.ts, .spec.ts)
   - Docs/config (.md, .json)
4. Process chunks in parallel (max 3 concurrent)
5. Merge results into unified preview

### Progress Display

```
Analyzing changes...
├─ Found 47 changed files (too large for single analysis)
├─ Splitting into 3 chunks
├─ Analyzing chunk 1/3 (auth module)... ✓
├─ Analyzing chunk 2/3 (api endpoints)... ✓
└─ Analyzing chunk 3/3 (tests & docs)... ✓
```

## Interactive Preview

### Simple Mode

```
[A]ccept, [e]dit, [c]ancel
```

- **A** - Accept and commit
- **e** - Open $EDITOR to modify message
- **c** - Cancel, no commit

### Compose Mode

```
Options: [A]ccept all, [e]dit, [s]kip, [q]uit
```

Per-commit options:
- **A** - Accept all remaining commits
- **a** - Accept this commit, move to next
- **e** - Edit this commit message in $EDITOR
- **s** - Skip this commit, files stay uncommitted
- **q** - Quit, stop processing

### Editor Integration

When user selects "edit":
1. Write commit message to temp file
2. Add commented section with changed files
3. Launch `$EDITOR` (falls back to vim/nano)
4. Wait for editor to close
5. Read modified message
6. Create commit with edited message

## Error Handling

### API Failures

**Network/timeout:**
```
✗ Failed to analyze changes after 3 attempts
Error: API request timeout

Try again or commit manually with: git commit
```

**Invalid API key:**
```
✗ Authentication failed - invalid API key
Run 'gita config' to update your credentials
```

**Rate limiting:**
```
✗ Rate limit exceeded
Please wait 60 seconds and try again
```

### Git State Issues

**No changes:**
```
Nothing to commit, working tree clean
```

**Merge conflict:**
```
✗ Cannot run during merge conflict
Resolve conflicts first, then use gita commit
```

**Not a git repo:**
```
✗ Not a git repository
Run 'git init' first
```

### User Interruption

Ctrl+C at any point:
```
⚠ Interrupted by user
No commits were created
```

## Project Structure

```
gita/
├── src/
│   ├── index.ts                 # CLI entry point
│   ├── commands/
│   │   ├── commit.ts           # Commit command (both modes)
│   │   └── config.ts           # Config command
│   ├── ai/
│   │   ├── provider.ts         # AI SDK integration
│   │   ├── prompts.ts          # Prompt templates
│   │   └── types.ts            # AI response types
│   ├── git/
│   │   ├── diff.ts             # Read git diffs
│   │   ├── status.ts           # Git status parsing
│   │   └── commit.ts           # Create commits
│   ├── grouping/
│   │   ├── chunker.ts          # Split large diffs
│   │   └── analyzer.ts         # Orchestrate AI analysis
│   ├── ui/
│   │   ├── preview.ts          # Show commit preview
│   │   ├── progress.ts         # Progress indicators
│   │   └── editor.ts           # Launch $EDITOR
│   ├── config/
│   │   ├── manager.ts          # Config CRUD
│   │   └── setup.ts            # First-run setup
│   └── utils/
│       ├── tokens.ts           # Token estimation
│       └── retry.ts            # Retry with backoff
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── docs/
│   └── plans/
├── package.json
├── tsconfig.json
├── bun.lockb
└── README.md
```

## Dependencies

```json
{
  "dependencies": {
    "ai": "^3.x",                    // Vercel AI SDK
    "@ai-sdk/anthropic": "^0.x",     // Claude provider
    "@ai-sdk/openai": "^0.x",        // OpenAI provider
    "@ai-sdk/google": "^0.x",        // Gemini provider
    "commander": "^12.x",            // CLI framework
    "chalk": "^5.x",                 // Terminal colors
    "ora": "^8.x",                   // Spinners/progress
    "prompts": "^2.x",               // Interactive prompts
    "execa": "^9.x",                 // Execute git commands
    "zod": "^3.x"                    // Schema validation
  },
  "devDependencies": {
    "@types/bun": "latest",
    "@types/prompts": "^2.x"
  }
}
```

## Distribution & Installation

### 1. Package Managers

```bash
# npm
npm install -g gita

# bun
bun install -g gita

# pnpm
pnpm install -g gita
```

Published to npm registry as `gita`.

### 2. Homebrew

```bash
# From tap
brew tap yourusername/gita
brew install gita

# Future: from homebrew-core
brew install gita
```

### 3. Direct Binaries

GitHub releases with pre-built binaries:
- `gita-macos-arm64`
- `gita-macos-x64`
- `gita-linux-x64`
- `gita-windows-x64.exe`

### 4. Install Script

```bash
curl -fsSL https://gita.dev/install.sh | sh
```

Auto-detects OS/arch and installs appropriate binary.

### Build Commands

```bash
# Development
bun run dev

# Build for current platform
bun build src/index.ts --outdir dist --target node

# Build single binaries (all platforms)
bun build --compile --target=bun-darwin-arm64 src/index.ts --outfile=dist/gita-macos-arm64
bun build --compile --target=bun-darwin-x64 src/index.ts --outfile=dist/gita-macos-x64
bun build --compile --target=bun-linux-x64 src/index.ts --outfile=dist/gita-linux-x64
bun build --compile --target=bun-windows-x64 src/index.ts --outfile=dist/gita-windows-x64.exe
```

## Security & Privacy

### API Key Security

- Config file permissions: `chmod 600`
- Never log API keys
- Mask in error messages: `sk-ant-***...***xyz`
- Support env vars for CI/CD

### Code Privacy

**What gets sent to AI:**
- File paths
- Git diffs (code changes only)

**What doesn't get sent:**
- Git history
- Repo metadata
- Remote URLs
- User information

**Sensitive file detection:**
```
⚠ Detected potential secrets file: .env
Continue sending to AI? [y/N]
```

Warns for: `.env`, `secrets.*`, `*.key`, `credentials.json`

### Network Security

- HTTPS only for all API calls
- No telemetry or tracking
- Clear offline error messages

## Testing Strategy

### Unit Tests

- AI provider integration (mocked responses)
- Token estimation
- Retry logic
- Git diff/status parsing
- Chunking algorithm
- Config management

### Integration Tests

- End-to-end with temp git repos
- Real API calls (CI only, with test keys)
- Binary compilation
- Multi-platform testing

### Manual Testing

- Actual projects
- Editor integration
- Interruption handling
- All installation methods

## Performance Targets

- **Small changes (1-10 files):** < 5 seconds
- **Medium changes (11-50 files):** < 15 seconds
- **Large changes (50+ files):** < 30 seconds

### Optimizations

- Parallel chunk analysis (max 3 concurrent)
- Filter binary files early
- Smart diff collection (only changed files)
- Token budget pre-check

## Future Roadmap

Not in v1, but designed for extensibility:

1. **Custom commit types** - User-defined types beyond standard
2. **Custom prompts** - Override AI prompt templates
3. **Commit templates** - Project-specific `.gita.json`
4. **PR description generation** - Analyze branch, generate PR text
5. **Commit history analysis** - Review and suggest improvements
6. **Hooks system** - Pre/post-commit callbacks
7. **Team learning** - Learn from repo's existing commits
8. **API/Library mode** - Programmatic usage

## Success Metrics

1. **Adoption** - GitHub stars, npm downloads
2. **Quality** - User-reported commit message quality
3. **Speed** - P95 processing time < 10s
4. **Reliability** - < 1% API failure rate (with retries)

## Open Questions

None - design approved and ready for implementation.

## Next Steps

1. Initialize project structure
2. Set up development environment
3. Create detailed implementation plan
4. Begin development
