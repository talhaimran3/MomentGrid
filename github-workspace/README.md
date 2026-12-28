# GitHub Workspace

Initial server-side building blocks for MomentGrid. This phase provides
GitHub account, organization and repository discovery and explicit in-memory
repository selection. It is not yet connected to the MomentGrid UI.

Run tests with `npm test` in this directory. No dependencies are required.

Import `createGitHubApi` only on the server and pass a privately configured
token. Use `createSelection` with IDs obtained from the authenticated API.
Selections must be persisted and reauthorized per request before production use.
Do not pass tokens to React or commit them.

Git operations, file editing, OAuth installation, persistent selections,
usage monitoring and UI are not implemented in this phase. No live GitHub
requests were made during tests.
