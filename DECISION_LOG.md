# Decision Log

## 1. Interpreting Ambiguous Requirements

**Recurring task completion — keep history or overwrite?**
The spec says "the next occurrence should be created automatically" but doesn't specify whether the original record should be preserved. I chose to mark the original as `COMPLETED` and create a _new_ todo for the next occurrence (linked via `recurrenceParentId`), rather than mutating the same record in place. This preserves a full history of past occurrences — closer to how real task-tracking tools (Todoist, Google Tasks) behave — at the cost of the todo count growing over time for long-running recurring tasks. This trade-off felt worth it given the emphasis on data integrity in the non-functional requirements ("Data should not be permanently lost").

**Deleting a task that other tasks depend on**
Not specified in the spec. I chose to **block** deletion if any other todo depends on it, rather than silently cascading the removal of the dependency link. This mirrors a foreign-key `RESTRICT` policy and keeps dependency relationships intentional — a user has to explicitly remove a dependency before deleting the underlying task, rather than have it silently disappear.

**Should COMPLETED also be blocked by unfinished dependencies?**
The spec only restricts moving to `IN_PROGRESS`: _"A dependent task cannot be moved to 'In Progress' until all of its dependencies are 'Completed.'"_ It says nothing about `COMPLETED` or `ARCHIVED`. I considered extending the same restriction to `COMPLETED` (it seems odd to mark a task done when its prerequisites aren't), but chose to implement the requirement exactly as written rather than infer a stricter rule the spec doesn't state. A user can technically mark a dependent task `COMPLETED` or `ARCHIVED` while its dependencies are still open — this is intentional, not a bug, and is called out here in case it's a point worth discussing.

**Should an ARCHIVED dependency count as "satisfied"?**
While testing, I noticed that if todo B (a dependency of A) is marked `ARCHIVED` rather than `COMPLETED`, A remains permanently `blocked` — since the dependency check only treats `COMPLETED` as satisfying a dependency. This is technically correct per the current business rule, but has an awkward edge case: if B is archived because it's no longer going to be done, A can never become unblocked without manual intervention (removing the dependency). I chose not to special-case `ARCHIVED` as "satisfied" (that would blur the distinction between "done" and "abandoned"), but a more complete implementation might surface a warning to the user when a dependency is archived, prompting them to resolve it manually.

**Multi-user support**
The non-functional requirements mention the API should "support multiple users accessing the same TODO list concurrently," which could mean either (a) one shared list all users see, or (b) each user has their own list with proper concurrent access. I implemented (b) with JWT authentication and per-user data scoping, since it's closer to how a real product would behave and was explicitly listed as a nice-to-have I chose to prioritize early, since it affects the data model significantly and is expensive to retrofit later.

**"Blocked/unblocked" dependency filter**
Not explicitly defined. I defined "blocked" as having at least one dependency not in `COMPLETED` status, and "unblocked" as having zero dependencies or all dependencies `COMPLETED`. A task with multiple dependencies only counts as unblocked once _all_ of them are done — this was tested explicitly as an edge case.

## 2. Key Architectural Decisions

**UUIDs instead of auto-increment IDs**
Chosen for multi-user safety (no risk of enumerable/guessable IDs across users) and to avoid coordination issues in a system designed for concurrent access.

**Soft deletes (`deletedAt` timestamp) instead of hard deletes**
Directly required by the non-functional requirements. All queries filter out soft-deleted records; nothing is ever physically removed from the database via the API.

**Dependency filtering moved from in-memory to database-level (Prisma `every`/`some`)**
Initially implemented the `dependencyStatus=blocked/unblocked` filter by fetching a page of results and filtering in application code. This caused pagination metadata (`total`, `totalPages`) to be inconsistent with the actual filtered results — the count query didn't share the same `where` clause as the filtered data. Fixed by expressing the filter as a Prisma relational query (`dependsOn: { every: {...} }` / `{ some: {...} }`), so filtering, counting, and pagination all use one consistent SQL-level condition. This was caught by manually testing against 10,000 seeded records before it reached the test suite — a good reminder that automated tests don't replace testing with realistic data volumes.

**Prisma + MySQL over a schemaless alternative**
The data model has clear relational structure (todos, users, and a many-to-many dependency graph), which maps naturally to relational tables and foreign keys. Prisma's typed client also made it easier to keep the dependency and recurrence logic correct while iterating quickly.

**Validation with Zod, not framework-level validators**
Zod schemas double as the source of truth for TypeScript types on request bodies, reducing the chance of validation and type definitions drifting apart.

**Circular dependency detection**
While manually testing the dependency feature, I discovered that the initial implementation allowed circular dependencies (e.g., A depends on B, and B depends on A), which would permanently deadlock both tasks — neither could ever move to `IN_PROGRESS`. I added a graph traversal check (`wouldCreateCycle`) that runs before any dependency update is accepted, walking the proposed dependency chain to detect if it would loop back to the task being updated. This covers both direct cycles (A↔B) and indirect ones (A→B→C→A), as well as a task depending on itself. Covered by dedicated tests for self-dependency, direct cycles, indirect cycles, and valid non-circular chains.

## 3. What I Chose Not to Build

- **Real-time updates across tabs/users** — listed as nice-to-have. Would require WebSockets or polling; skipped to prioritize correctness of the core CRUD, dependency, and recurrence logic first.
- **Bulk operations** (e.g. "complete all in a group") — no grouping concept exists in the current data model; would need a "project" or "tag" entity first, which felt like scope creep beyond the core requirements.
- **CI/CD pipeline** — Docker Compose is included for local reproducibility, but no GitHub Actions workflow was set up given the time available. Tests are runnable locally and would be trivial to wire into CI.
- **Cursor-based pagination** — the current offset-based pagination (`skip`/`take`) was measured at under 50ms against 10,000 records, comfortably meeting the stated requirement. Offset pagination degrades at much larger scale (100k+ records with deep pagination), but implementing cursor-based pagination now would be solving a problem the current requirements don't have.
- **Refresh tokens / token revocation** — JWTs are issued with a 7-day expiry and no revocation list. Acceptable for this project's scope, but a production system would need refresh tokens and a revocation mechanism (e.g. a token blocklist in Redis).

## 4. What I'd Do Differently With More Time

- Add cycle detection to the `createTodo` endpoint as well for full symmetry, even though the current risk there is low (a brand-new todo can't yet be depended upon by anything).
- Add **cursor-based pagination** as an option for very large datasets, alongside the existing offset pagination.
- Add **rate limiting** on the auth endpoints (currently unprotected against brute-force login attempts).
- Extract the recurrence date-calculation logic into a more thoroughly unit-tested standalone module, especially around edge cases like month-end dates (e.g. a monthly recurrence starting on Jan 31st).
- Add end-to-end tests (e.g. Playwright) covering the full flow through the actual UI, rather than relying solely on backend integration tests and manual UI verification.
- Set up a minimal CI pipeline (GitHub Actions) to run the test suite automatically on push.
