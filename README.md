# Draftly — Collaborative Document Editor

A lightweight, Google Docs-inspired document editor built as part of the Ajaia AI-Native Engineering Assessment.

Draftly enables users to create, edit, organize, import, and share documents with role-based access control. It includes automatic saving, persistent storage, and a rich-text editing experience.

## Features

### Document Management
- Create new documents.
- Rename existing documents.
- Edit document content using a rich-text editor.
- Automatically save changes.
- Restore the last-opened document after refreshing.
- Search and organize documents.

### Rich Text Editing
- Rich-text editing powered by Tiptap.
- Support for common formatting options.
- Live editing experience.

### File Import
- Import `.txt` files.
- Import `.md` files.
- Convert imported text into editable document content.
- File size validation (2 MB maximum).

### Collaboration and Permissions

Draftly supports three access levels:

| Role | Read | Edit | Manage Sharing |
|---|---|---|---|
| Owner | Yes | Yes | Yes |
| Editor | Yes | Yes | No |
| Viewer | Yes | No | No |

Permissions are enforced by the backend API.

### Persistence
- JSON-based file storage.
- Document data persists across application restarts.
- Selected demo user persists using browser local storage.
- Last-opened document is restored automatically.

## Technology Stack

**Frontend**
- React
- Vite
- Tiptap
- Lucide React
- CSS

**Backend**
- Node.js
- Express.js
- Multer

**Testing**
- Node.js built-in test runner
- Supertest

**Storage**
- JSON file-based persistence

## Project Structure

```text
draftly/
├── client/
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
├── server/
│   ├── data/
│   ├── uploads/
│   ├── index.js
│   ├── index.test.js
│   └── store.js
├── package.json
├── package-lock.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Clone or download the project, then run:

```bash
npm install
cd client
npm install
cd ..
```

### Environment Configuration

Create `server/.env`:

```env
PORT=4000
CLIENT_URL=http://localhost:5173
DATA_FILE=./server/data/db.json
```

### Run the Application

From the project root:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:4000
```

## Demo Users

The application includes three demo users:

| Name | Email | User ID |
|---|---|---|
| Sheheryar Khan | sheheryar@draftly.app | user_1 |
| Alex Morgan | alex@draftly.app | user_2 |
| Sarah Chen | sarah@draftly.app | user_3 |

Use the user selector in the application to test collaboration and permissions.

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API health check |
| GET | `/api/users` | List demo users |
| GET | `/api/documents` | List accessible documents |
| POST | `/api/documents` | Create document |
| GET | `/api/documents/:id` | Retrieve document |
| PUT | `/api/documents/:id` | Update document |
| POST | `/api/documents/:id/share` | Share document |
| DELETE | `/api/documents/:id/share/:userId` | Remove access |
| POST | `/api/import` | Import TXT or Markdown file |

## Automated Testing

Run the automated test suite:

```bash
npm test
```

The current test suite covers:

- Authentication validation.
- Document creation and retrieval.
- Document updates.
- Owner sharing permissions.
- Editor access and editing.
- Viewer read-only access.
- Unauthorized editing attempts.
- Sharing permission restrictions.

## Architecture

Draftly uses a React frontend communicating with an Express REST API.

The backend handles:
- Demo-user identification.
- Document access validation.
- Role-based permissions.
- Document creation and updates.
- File import validation.
- Persistent storage.

The JSON storage layer provides a lightweight persistence mechanism suitable for this assessment prototype.

## AI-Assisted Development Workflow

AI tools were used as part of the development workflow to support implementation, debugging, code review, and testing.

The development process involved:

1. Breaking assessment requirements into smaller implementation tasks.
2. Building the frontend and backend incrementally.
3. Using AI assistance to investigate and resolve development issues.
4. Reviewing API behavior and role-based access control.
5. Creating automated tests for critical functionality.
6. Manually validating application behavior through browser testing.

Implementation decisions and final behavior were verified through local execution and automated tests.

## Known Limitations

- Demo-user selection is used instead of production authentication.
- JSON storage is intended for a single-instance assessment prototype, not concurrent production workloads.
- Real-time multi-user synchronization is not implemented.
- File import currently supports TXT and Markdown formats.
- Production deployment requires secure authentication, database-backed persistence, and additional operational safeguards.

## Future Improvements

- Real-time collaboration using WebSockets.
- Production authentication and user management.
- PostgreSQL or MongoDB persistence.
- Document version history.
- Comments and collaborative editing.
- Cloud file storage.
- Production deployment and monitoring.

---

**Project:** Draftly  
**Assessment:** Ajaia AI-Native Engineering Assessment  
**Status:** Functional prototype