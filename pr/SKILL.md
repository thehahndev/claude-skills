---
name: pr
description: Create a branch name, short commit message, and pull request title and description. Use when the user asks to open or prepare a PR, write a commit message, or name a branch for the current changes.
---

Inspect the current branch's staged changes, unstaged changes, and untracked files to understand what has changed. Then produce a semantic branch name, a Conventional Commits message, and a pull request title and description.

Also check the recent `git log` — if the repository's history already follows different conventions (different prefixes, types, or message style), prefer the repository's conventions over the defaults below.

Use only read-only git commands (`git status`, `git diff`, `git log`). Do not create branches, commits, or pull requests — output the suggestions for the user to apply.

# Branch prefix conventions

| Prefix | Use for |
|--------|---------|
| `feature/` | new features |
| `fix/` | bug fixes |
| `hotfix/` | urgent production fixes |
| `refactor/` | code cleanup with no behaviour change |
| `perf/` | performance improvements |
| `docs/` | documentation only |
| `test/` | tests only |
| `ci/` | CI/CD pipeline changes |
| `chore/` | maintenance (deps, tooling, config) |

After the prefix, the branch name is lowercase, hyphen-separated, and short (roughly 2–5 words), e.g. `feature/add-checklist-search`.

# Commit message — Conventional Commits format

```
<type>(<optional scope>): <short description>
```

- **type** must match the branch prefix (e.g. `feature/` → `feat`, `fix/` → `fix`, `docs/` → `docs`, `chore/` → `chore`, `perf/` → `perf`, `test/` → `test`, `ci/` → `ci`, `hotfix/` → `fix`)
- **scope** is optional; use the affected module, file, or area (e.g. `auth`, `readme`, `api`)
- **description** is lowercase, imperative mood, no trailing period, ≤ 72 chars total

# Pull request description — scale to complexity

Assess the size and impact of the changes, then choose the appropriate level of detail:

**Minor** (trivial edits, single file, obvious intent — e.g. typo fix, small config tweak):
- One-sentence summary. No sections needed.

**Moderate** (a few files changed, self-contained feature or fix):
```
## Summary
- <bullet points describing what changed and why>

## Test plan
- <checklist of what to verify>
```

**Complex** (many files, architectural change, breaking change, or non-obvious motivation):
```
## Summary
<short paragraph: what this does and why>

## Changes
- <key change 1>
- <key change 2>

## Breaking changes
<describe any, or remove this section if none>

## Test plan
- <checklist of what to verify>
```

Use your judgement — err on the side of brevity unless the changes genuinely need more context.

# Output format

Wrap the PR description body in a fenced markdown code block so the raw markdown is easy to select and copy from the terminal.
