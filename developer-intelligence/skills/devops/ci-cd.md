---
name: CI/CD with GitHub Actions
category: devops
description: Build, test, audit and deploy pipelines on GitHub Actions, including scheduled jobs.
tags: [ci-cd, ci, cd, github-actions, devops, docker, deploy, pipeline]
related: [api-security]
confidence: high
last_verified: 2026-12-03
---

# CI/CD with GitHub Actions
**Versions / compatibility:** GitHub-hosted runners; `actions/checkout@v4`, `actions/setup-node@v4`.

## Purpose
Every change is automatically built, tested and deployable.

## When to use
Any repository with more than one contributor or any deployment target.

## Technical concepts
Workflows, jobs, matrix builds, caching, environments with approvals, OIDC for cloud credentials, `schedule` cron (UTC).

## Recommended architecture
PR: lint → unit → integration → audit. Main: the same, then build image → deploy to staging → manual approval → production.

## Implementation patterns
```yaml
on: { pull_request: {}, push: { branches: [main] } }
permissions: { contents: read }
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci && npm test && npm audit --audit-level=high
```

## Best practices
Least-privilege `permissions:`. Pin third-party actions to a SHA. Use `concurrency` groups to avoid overlapping deploys.

## Security considerations
Don't run `pull_request_target` with an untrusted checkout. Use OIDC instead of long-lived cloud keys.

## Performance considerations
Cache dependencies, split slow suites with a matrix, and use path filters.

## Common mistakes
Cron times assumed to be local (they're UTC; 00:00 IST = `30 18 * * *`); secrets echoed in logs.

## Testing methods
`act` for local dry runs; required status checks on protected branches.

## Related skills
api-security

## Official documentation
- https://docs.github.com/actions
- https://docs.github.com/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions

## GitHub references
- **[traefik/traefik](https://github.com/traefik/traefik)** — The Cloud Native Application Proxy <!-- repo:traefik/traefik -->
  - Meta: Go, license MIT, ★65,930; seen 2026-12-03; topics: consul, docker, gateway, gatewayapi, go, golang
  - Status: unverified lead — review before relying on it.
- **[gogs/gogs](https://github.com/gogs/gogs)** — The painless way to host your own Git service <!-- repo:gogs/gogs -->
  - Meta: Go, license MIT, ★48,026; seen 2026-12-03; topics: agent-orchestration, agentic-ai, agentic-workflow, docker, git, go
  - Status: unverified lead — review before relying on it.
- **[ToolJet/ToolJet](https://github.com/ToolJet/ToolJet)** — Open-source foundation of ToolJet AI - the enterprise app generation platform for internal tools, dashboards, business applications, workflows and AI agents. Build visually, from a prompt, or from Cla <!-- repo:ToolJet/ToolJet -->
  - Meta: HTML, license AGPL-3.0, ★41,350; seen 2026-12-03; topics: ai-app-builder, docker, internal-applications, internal-project, internal-tool, internal-tools
  - Status: unverified lead — review before relying on it.
- **[aquasecurity/trivy](https://github.com/aquasecurity/trivy)** — Find vulnerabilities, misconfigurations, secrets, SBOM in containers, Kubernetes, code repositories, clouds and more <!-- repo:aquasecurity/trivy -->
  - Meta: Go, license Apache-2.0, ★40,002; seen 2026-12-03; topics: containers, devsecops, docker, go, golang, hacktoberfest
  - Status: unverified lead — review before relying on it.
- **[portainer/portainer](https://github.com/portainer/portainer)** — Making Docker and Kubernetes management easy. <!-- repo:portainer/portainer -->
  - Meta: TypeScript, license Zlib, ★38,953; seen 2026-12-03; topics: docker, docker-compose, docker-container, docker-deployment, docker-image, docker-swarm
  - Status: unverified lead — review before relying on it.
- **[podman-container-tools/podman](https://github.com/podman-container-tools/podman)** — Podman: A tool for managing OCI containers and pods. <!-- repo:podman-container-tools/podman -->
  - Meta: Go, license Apache-2.0, ★33,448; seen 2026-12-03; topics: containers, docker, kubernetes, linux, oci
  - Status: unverified lead — review before relying on it.
