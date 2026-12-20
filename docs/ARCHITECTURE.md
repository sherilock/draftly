# Draftly — System Architecture

## 1. Overview

Draftly follows a client-server architecture.

The React frontend communicates with a Node.js/Express backend through REST API endpoints. The backend validates user access, applies document permissions, and manages persistent document storage.

## 2. Architecture Diagram

```mermaid
flowchart TD
    U[Demo Users] --> UI[React + Vite Frontend]
    UI --> ED[Tiptap Rich Text Editor]
    UI --> API[Express REST API]
    API --> AUTH[Demo User Validation]
    API --> ACL[Role-Based Access Control]
    API --> IMP[TXT / Markdown Import]
    AUTH --> STORE[JSON Storage Layer]
    ACL --> STORE
    IMP --> STORE
    STORE --> DB[(db.json)]
```

## 3. Frontend

The frontend is built with React and Vite.

Responsibilities:
- Document listing and navigation.
- Rich-text editing through Tiptap.
- Document creation and renaming.
- Automatic saving.
- File import interface.
- User selection and sharing controls.
- Role-aware read-only editing behavior.

## 4. Backend

The backend uses Express.js.

Responsibilities:
- Validate demo-user identity.
- Expose REST API endpoints.
- Create, retrieve, and update documents.
- Enforce owner, editor, and viewer permissions.
- Validate imported files.
- Persist document changes.

## 5. Data Storage

The current prototype uses a JSON file as its storage layer.

The data model contains:

**Users**
- id
- name
- email

**Documents**
- id
- title
- content
- ownerId
- sharedWith
- createdAt
- updatedAt

**Sharing**
- userId
- role

## 6. Permission Model

- Owner: Full document access and sharing management.
- Editor: Read and update document content.
- Viewer: Read-only access.

Backend authorization is enforced independently of frontend controls.

## 7. Persistence

Document changes are saved through API requests. Browser local storage remembers the selected demo user and last-opened document.

## 8. Current Architectural Limitations

- JSON file storage is not suitable for concurrent production workloads.
- Demo-user selection is not a substitute for secure authentication.
- Real-time collaboration is not implemented.
- Multi-instance deployment would require shared database storage.

## 9. Future Architecture Improvements

- PostgreSQL database.
- Secure authentication and session management.
- WebSocket-based real-time collaboration.
- Document version history.
- Cloud-based file storage.
- Centralized logging and monitoring.