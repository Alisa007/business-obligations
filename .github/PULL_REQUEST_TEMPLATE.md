<!-- Required: title this PR as a Conventional Commit, e.g. feat(scope): add capability or fix: correct behavior.
CI checks the title and the squash-merge commit uses it for release versioning. See AGENTS.md and CONTRIBUTING.md. -->

## What changed

## Source (for data changes)

Link to the official agency page or statute:

## Checklist

- [ ] PR title follows the Conventional Commit format (`type(scope): summary` or `type: summary`)
- [ ] `npm run check` passes
- [ ] Snapshot diff reviewed (`npm run test:update`) and shows only intended changes
- [ ] `CHANGELOG.md` updated under Unreleased
- [ ] `verified.sources` / `verified.on` updated for changed state data
