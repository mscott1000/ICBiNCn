# Repository Agent Rules

## Userscript versioning and release

Keep the Tampermonkey name (`ICBiNCn`), namespace, and update URLs stable. Use `2.xxx` for the userscript version and increment it for each published build, including multiple builds on the same day. Rebuild the tracked paste-install bundle when the source changes. Publish GitHub release assets only when the user authorizes a release. Follow the release steps in README.md.

## Jotform table visual-change data requirement
Before making changes that visually alter Jotform table rows or columns, follow `docs/jotform-table-visual-change-instructions.md`: analyze the existing captured Jotform row HTML/data in the repo first, and ask the Codex user for more representative data if the existing data is not sufficient to safely and accurately implement the requested change.

## Current userscript release

- Version: `2.006`
- Userscript title: `ICBiNCn`

## Last public userscript release

- Public version: [`v2.006`](https://github.com/mscott1000/ICBiNCn/releases/tag/v2.006)
- Published: `2026-12-11T21:48:54Z`
- Release commit: `2db535ba9bd178f950691ddfba130dfae77f3e51`

Before reporting delivery of any project change, check GitHub's latest public release with `gh release view --json tagName,publishedAt,url`. Include a **Last public release** line with the verified tag and publication time in the final response. If the check fails, identify the recorded value as last verified.

Refresh this record whenever the latest public release changes. For a new release, wait for successful publication and verify the public update metadata and script before recording GitHub's `publishedAt` timestamp and the commit referenced by the release tag. Commit the record as a documentation update after publication. An ordinary commit, PR merge, version bump, or tag push does not by itself change this record.

## GitHub delivery workflow

For completed, verified changes, commit and push a feature branch, then open a pull request against the default branch ready for review (`draft: false`; omit `--draft` with `gh pr create`). Use a final descriptive title without a `[WIP]` prefix. Drafts are only for work explicitly requested as draft or unfinished. If an existing PR is a draft and the work is complete, mark it ready for review automatically.

Verify the remote branch matches the local commit and that the PR is open with `draft: false` before reporting completion. Report any blocker instead of stopping at local edits. Keep merging separate: merge only when the user authorizes it. This rule supersedes the draft-PR defaults in older workflow instructions.

## Required completion checklist for Codex

For requested code changes, unless the user explicitly requests local-only work:

1. Update the source and required generated files, including the userscript metadata and current release entry when applicable.
2. Run the appropriate checks and review the final diff against the latest target branch.
3. Commit only the task's changes on a feature branch.
4. Push that branch to GitHub.
5. Verify that the remote branch contains the exact local commit.
6. Open or update a pull request against the default branch, ready for review for completed work, and verify its head commit and state.
7. Report the PR URL, branch, commit hash, and validation results. If committing, pushing, or PR creation is blocked, report the blocker and mark GitHub delivery incomplete; do not present local edits as completed delivery.

A plain-language edit request authorizes implementation, validation, committing, pushing, and PR preparation without another pre-edit approval round. The user reviews the concrete PR and can request refinements or authorize merging. After merge authorization, merge through GitHub and verify the merged state before reporting success. Creating a PR does not itself mean it has been merged.

This checklist governs Codex's completion workflow and supersedes conflicting pre-edit approval or draft-default instructions in older workflow documents. Explicit user instructions still take precedence.
