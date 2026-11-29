# CLAUDE.md

## Installed tools

- **Plugins** (declared in `.claude/settings.json`, installed automatically when the project is trusted):
  - Superpowers, agent-skills — engineering workflow (planning, TDD, review)
  - impeccable, frontend-design — UI design quality
  - HyperFrames — video from HTML (`npx hyperframes`, needs Node 22+ and FFmpeg)
  - humanizer — removes signs of AI writing
  - linkedin-agent — 11 LinkedIn skills (posts, comments, profile, plan)
  - Lemo OpusCar (`lemomo-ai/lemo-opuscar`) — 99 code-rendered film styles
  - Ponytail (`DietrichGebert/ponytail`) — simplest-solution mode, cuts token cost
- **Video toolchain**: FFmpeg, faster-whisper (transcripts/captions), yt-dlp (reference downloads), HyperFrames. Work folders: `videos/raw`, `videos/references`, `videos/final` (media is git-ignored). See `docs/video-tools-analysis.md`.
- **Agent-Reach** (`.claude/skills/agent-reach`, CLI `agent-reach`) — read-only access to X, Reddit, LinkedIn, Instagram, YouTube. Install with `uv tool install https://github.com/Panniantong/Agent-Reach/releases/latest/download/agent-reach.zip` (the PyPI `agent-reach` is a different project).
- **Project skills** (`.claude/skills/`): find-skills, hypit (video from a reference; CLI `hypit`), graphify (codebase knowledge graph; CLI `graphify`).
- **Remotion skills** — synced from the claude.ai account.
- **MCP servers** (`.mcp.json`): Playwright and Chrome DevTools (headless browser automation and debugging), Context7 (up-to-date library docs; no key needed).
- **gstack**, and the `graphify`, `skillspector` and `hypit` CLIs — installed by the cloud environment's setup script.
- **SkillSpector** — scan any new skill before installing it: `skillspector scan <path-or-repo-url> --no-llm`.
- **gstack**: If it is missing, install it with:

  ```bash
  git clone --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack
  cd ~/.claude/skills/gstack && ./setup
  ```

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
