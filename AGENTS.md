# AGENTS.md — SupportDesk

## Scope and provenance

These working rules and AI usage notes were recorded on 8 December 2026 during
portfolio finalization. They describe the actual assisted development workflow
and guidance for future changes; this file is not presented as an original
instruction file that existed before implementation.

## AI-assisted development

ChatGPT was used for planning, code analysis, generation of implementation
patches and ZIP packages, test scripts, troubleshooting, review explanations
and documentation. The developer supplied the existing source, chose the
scope and functional requirements, applied the changes locally, ran tests in
WSL/Docker, reported errors and results, checked behavior in the browser, and
executed Git commits and pushes. AI-generated code was not assumed to be
correct merely because it was generated; changes were exercised in the actual
environment. This does not imply a line-by-line independent human audit of every
file. Historical notes and reported verification are in [development records](docs/development/README.md).

## Project rules

- Inspect the existing implementation before suggesting or changing code.
- Keep changes small, focused and consistent with existing PHP/TypeScript style.
- Maintain clear separation between controllers, services, entities, API clients
  and UI components. Avoid unnecessary dependencies or rewrites.
- Enforce authorization in Symfony, not only in React. Regular users may view
  and edit their own eligible tickets; administrator-only operations must stay protected.
- Preserve validation, status transition rules and event semantics. Document
  any API contract or schema change and supply a migration when required.
- Never commit actual credentials, JWT private keys, personal access tokens,
  client data, generated dependencies or local environment files.
- Do not remove Docker volumes or reset data without explicit confirmation.
- Keep asynchronous behavior and its limitations explicit; do not claim
  exactly-once delivery or atomic database/broker updates.
- Run tests after changes, inspect `git diff` and `git diff --check`, and commit
  only the intended files. Report checks that could not be executed.
- Do not alter commit dates or manufacture past development history.

## Verification

From the repository root, with the local environment running:

```bash
bash scripts/check.sh
bash scripts/check.sh --api
```

The second command requires demo account passwords and creates test data.
For messaging checks, follow [Messenger reliability](docs/messenger-reliability.md).
GitLab CI independently runs isolated backend checks and frontend lint/build;
live integration checks are local. Do not describe CI as production deployment.
