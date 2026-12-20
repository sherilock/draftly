# Draftly — AI-Assisted Engineering Workflow

## 1. Development Approach

Draftly was developed using an iterative, AI-assisted engineering workflow.

The objective was to translate product requirements into working software while maintaining control over implementation decisions, debugging, testing, and validation.

AI was used as an engineering assistant rather than as a replacement for engineering judgment.

## 2. Requirement Breakdown

The assessment requirements were divided into smaller development tasks:

- Frontend application setup.
- Backend API development.
- Document management.
- Rich-text editing.
- Automatic saving and persistence.
- File import.
- Role-based sharing permissions.
- Automated testing.
- Documentation and build validation.

## 3. AI-Assisted Implementation

AI assistance supported:

- Generating initial implementation structures.
- Reviewing React component logic.
- Debugging frontend and backend issues.
- Investigating Tiptap editor behavior.
- Improving document persistence.
- Implementing role-based access control.
- Creating automated API tests.
- Preparing project documentation.

## 4. Debugging and Problem Solving

Development issues were investigated using an iterative process:

1. Reproduce the issue.
2. Inspect the relevant implementation.
3. Identify the likely root cause.
4. Apply a focused change.
5. Restart or refresh the application when necessary.
6. Verify the result manually.
7. Add automated tests where appropriate.

Examples included:

- Resolving duplicate Tiptap extension registration.
- Fixing editor initialization behavior.
- Restoring the last-opened document.
- Persisting selected demo-user state.
- Verifying backend permission enforcement.

## 5. Testing and Verification

AI-assisted test development was followed by execution of the tests locally.

The current automated suite validates:

- Document creation.
- Document retrieval.
- Document updates.
- Editor access.
- Viewer restrictions.
- Owner-only sharing management.
- Unauthorized access attempts.

The production frontend build was also executed successfully.

## 6. Engineering Judgment

Generated suggestions were reviewed and tested before being treated as working solutions.

The development process prioritized:
- Functional correctness.
- Maintainable implementation.
- Clear permission boundaries.
- Reproducible testing.
- Transparent documentation of limitations.

## 7. Future Improvements

Further AI-assisted improvements could include:

- More comprehensive edge-case testing.
- Performance profiling.
- Security review.
- Accessibility testing.
- Database migration planning.
- Automated deployment workflows.

## 8. Summary

AI assistance accelerated implementation, debugging, test creation, and documentation.

Final implementation behavior was validated through local execution, browser testing, automated API tests, and a successful production build.