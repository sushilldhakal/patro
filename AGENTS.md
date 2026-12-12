<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

# The API server is Rust (`apps/rust`)

The owner cut production over to the Rust server on 2026-11-25 ("go live rust
instead of python", then "no more python server"). `apps/rust` is the only API
server: deployed by `.github/workflows/deploy.yml` and `scripts/deploy.sh`,
behind nginx on port 8000. The Python FastAPI app in `apps/api` no longer runs
anywhere; nothing may be linked to it again.

- Deploys, systemd, nginx and Cloudflare changes still go through the existing
  workflow and scripts, not by hand on the production server (193.123.67.133).
