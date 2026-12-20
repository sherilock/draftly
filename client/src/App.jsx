
import { useCallback, useEffect, useMemo, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  FileText, Plus, Search, Share2, Upload, Bold, Italic, Underline as UnderlineIcon,
  List, ListOrdered, Heading1, Heading2, ChevronDown, Clock, Users,
  MoreHorizontal, Check, X, PanelLeftClose, FilePlus2, LoaderCircle
} from "lucide-react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "/api";

function App() {
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [activeDoc, setActiveDoc] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("<p>Start writing your ideas here...</p>");
  const [permission, setPermission] = useState("owner");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [shareOpen, setShareOpen] = useState(false);
  const [shareUser, setShareUser] = useState("");
  const [shareRole, setShareRole] = useState("viewer");
  const [busy, setBusy] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [notice, setNotice] = useState("");
  const [lastOpenedDocId, setLastOpenedDocId] = useState(
  () => localStorage.getItem("draftly-last-document") || ""
);

  const headers = useMemo(() => ({
    "Content-Type": "application/json",
    "x-user-id": user?.id || ""
  }), [user]);

  const notify = (message) => {
    setNotice(message);
    setTimeout(() => setNotice(""), 3000);
  };

  const request = useCallback(async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers || {})
      }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  }, [headers]);

  const refreshDocuments = useCallback(async () => {
    if (!user) return;
    const result = await request("/documents");
    setDocuments(result);
  }, [user, request]);

 useEffect(() => {
  fetch(`${API}/users`)
    .then((r) => r.json())
    .then((data) => {
      setUsers(data);

      const savedUserId = localStorage.getItem("draftly-user");
      const savedUser = data.find(
        (u) => u.id === savedUserId
      );

      if (savedUser) {
        setUser(savedUser);
      } else if (data.length) {
        setUser(data[0]);
        localStorage.setItem("draftly-user", data[0].id);
      }
    })
    .catch(() => notify("Cannot connect to the Draftly API."));
}, []);

useEffect(() => {
  if (!user) return;

  const restoreDocument = async () => {
    try {
      setActiveDoc(null);

      await refreshDocuments();

      const savedId = localStorage.getItem("draftly-last-document");

      if (savedId) {
        await openDocument(savedId);
      }
    } catch (e) {
      notify(e.message);
    }
  };

  restoreDocument();
}, [user, refreshDocuments]);

  const openDocument = async (id) => {
    try {
      setBusy(true);
      const doc = await request(`/documents/${id}`);
      setActiveDoc(doc);
      localStorage.setItem("draftly-last-document", id);
setLastOpenedDocId(id);
      setTitle(doc.title);
      setContent(doc.content || "<p></p>");
      setPermission(doc.permission || "owner");
      setSaveStatus("Saved");
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  const createDocument = async () => {
    try {
      const doc = await request("/documents", {
        method: "POST",
        body: JSON.stringify({
          title: "Untitled document",
          content: "<p>Start writing your ideas here...</p>"
        })
      });
      await refreshDocuments();
      await openDocument(doc.id);
    } catch (e) {
      notify(e.message);
    }
  };

const editor = useEditor({
  extensions: [StarterKit],
  content: "<p></p>",
  editable: permission !== "viewer",
  onUpdate: ({ editor }) => {
    setContent(editor.getHTML());
    setSaveStatus("Unsaved changes");
  },
});

useEffect(() => {
  if (!editor || !activeDoc) return;

  editor.setEditable(permission !== "viewer");

  editor.commands.setContent(
    activeDoc.content || "<p></p>",
    { emitUpdate: false }
  );

  setContent(activeDoc.content || "<p></p>");
}, [editor, activeDoc?.id, permission]);

 useEffect(() => {
  if (!activeDoc || !editor || permission === "viewer") return;

  const documentId = activeDoc.id;
  const documentTitle = title;
  const documentContent = content;

  const timer = setTimeout(async () => {
    try {
      setSaveStatus("Saving...");

      await request(`/documents/${documentId}`, {
        method: "PUT",
        body: JSON.stringify({
          title: documentTitle,
          content: documentContent
        })
      });

      // Don't update the status if the user has switched documents.
      if (activeDoc?.id === documentId) {
        setSaveStatus("Saved");
        refreshDocuments();
      }
    } catch (e) {
      if (activeDoc?.id === documentId) {
        setSaveStatus("Save failed");
        notify(e.message);
      }
    }
  }, 1200);

  return () => clearTimeout(timer);
}, [
  title,
  content,
  activeDoc?.id,
  permission,
  editor,
  request,
  refreshDocuments
]);

  const renameDocument = (value) => {
    setTitle(value);
    setSaveStatus("Unsaved changes");
  };

  const shareDocument = async () => {
    if (!shareUser || !activeDoc) return;
    try {
      await request(`/documents/${activeDoc.id}/share`, {
        method: "POST",
        body: JSON.stringify({ userId: shareUser, role: shareRole })
      });
      await refreshDocuments();
      const updated = await request(`/documents/${activeDoc.id}`);
      setActiveDoc(updated);
      notify("Document shared successfully.");
      setShareOpen(false);
      setShareUser("");
    } catch (e) {
      notify(e.message);
    }
  };

  const removeShare = async (userId) => {
    try {
      await request(`/documents/${activeDoc.id}/share/${userId}`, {
        method: "DELETE"
      });
      const updated = await request(`/documents/${activeDoc.id}`);
      setActiveDoc(updated);
      await refreshDocuments();
      notify("Access removed.");
    } catch (e) {
      notify(e.message);
    }
  };

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      setBusy(true);
      const response = await fetch(`${API}/import`, {
        method: "POST",
        headers: { "x-user-id": user.id },
        body: form
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Import failed");
      await refreshDocuments();
      await openDocument(data.id);
      notify("File imported successfully.");
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "all" || doc.access === filter;
    return matchesSearch && matchesFilter;
  });

  const ownerName = (id) => users.find((u) => u.id === id)?.name || "Unknown";

  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString(undefined, {
      month: "short", day: "numeric"
    });
  };

  const button = (label, icon, action, active = false, disabled = false) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      className={`tool-button ${active ? "active" : ""}`}
      onClick={action}
    >
      {icon}
    </button>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><FileText size={21} /></div>
          <span>draftly<span className="brand-dot">.</span></span>
        </div>

        <button className="new-document" onClick={createDocument}>
          <Plus size={18} /> New document
        </button>

        <div className="side-label">WORKSPACE</div>
        <button className={`nav-item ${filter === "all" ? "selected" : ""}`} onClick={() => setFilter("all")}>
          <FileText size={17} /> All documents
          <span className="nav-count">{documents.length}</span>
        </button>
        <button className={`nav-item ${filter === "owned" ? "selected" : ""}`} onClick={() => setFilter("owned")}>
          <FilePlus2 size={17} /> My documents
        </button>
        <button className={`nav-item ${filter === "shared" ? "selected" : ""}`} onClick={() => setFilter("shared")}>
          <Users size={17} /> Shared with me
        </button>

        <div className="sidebar-bottom">
          <div className="side-label">DEMO ACCOUNT</div>
          <div className="account-selector">
            <div className="avatar">{user?.name?.charAt(0) || "U"}</div>
            <div className="account-details">
              <strong>{user?.name || "Loading..."}</strong>
              <span>Demo workspace</span>
            </div>
            <ChevronDown size={16} />
            <select
              aria-label="Switch demo user"
              className="user-select"
              value={user?.id || ""}
              onChange={(e) => {
  const selectedUser = users.find(
    (u) => u.id === e.target.value
  );

  setUser(selectedUser);
  localStorage.setItem("draftly-user", selectedUser.id);
}}
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div className="sidebar-footnote">Draftly · Built for shared work</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>{activeDoc ? title || "Untitled" : "Documents"}</strong>
          </div>
          <div className="topbar-actions">
            {activeDoc && (
              <>
                <span className="save-status">
                  {saveStatus === "Saving..." && <LoaderCircle size={13} className="spin" />}
                  {saveStatus === "Saved" && <Check size={13} />}
                  {saveStatus}
                </span>
                {permission === "owner" && (
                  <button className="share-button" onClick={() => setShareOpen(true)}>
                    <Share2 size={16} /> Share
                  </button>
                )}
              </>
            )}
          </div>
        </header>

        {!activeDoc ? (
          <section className="dashboard">
            <div className="welcome-row">
              <div>
                <div className="eyebrow">YOUR WORKSPACE</div>
                <h1>Good work starts here.</h1>
                <p>Capture ideas, create documents and keep everyone in sync.</p>
              </div>
              <button className="primary-button" onClick={createDocument}>
                <Plus size={17} /> Create document
              </button>
            </div>

            <div className="stats-row">
              <div className="stat-card">
                <span>All documents</span>
                <strong>{documents.length}</strong>
              </div>
              <div className="stat-card">
                <span>Owned by you</span>
                <strong>{documents.filter((d) => d.access === "owned").length}</strong>
              </div>
              <div className="stat-card">
                <span>Shared with you</span>
                <strong>{documents.filter((d) => d.access === "shared").length}</strong>
              </div>
            </div>

            <div className="documents-heading">
              <div>
                <h2>Your documents</h2>
                <p>Everything you're working on, in one place.</p>
              </div>
              <div className="document-actions">
                <label className="import-button">
                  <Upload size={16} /> Import file
                  <input type="file" accept=".txt,.md,text/plain,text/markdown" onChange={importFile} hidden />
                </label>
              </div>
            </div>

            <div className="search-box">
              <Search size={17} />
              <input
                placeholder="Search documents..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            {busy ? (
              <div className="empty-state"><LoaderCircle className="spin" /> Loading...</div>
            ) : filteredDocs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><FileText size={27} /></div>
                <h3>{query ? "No matching documents" : "Your workspace is ready"}</h3>
                <p>{query ? "Try another search." : "Create your first document or import an existing text file."}</p>
                {!query && <button className="primary-button" onClick={createDocument}><Plus size={16} /> Create your first document</button>}
              </div>
            ) : (
              <div className="document-grid">
                {filteredDocs.map((doc) => (
                  <button className="document-card" key={doc.id} onClick={() => openDocument(doc.id)}>
                    <div className="document-card-top">
                      <div className="doc-icon"><FileText size={20} /></div>
                      <MoreHorizontal size={19} className="muted-icon" />
                    </div>
                    <h3>{doc.title}</h3>
                    <p>{doc.access === "owned" ? "Owned by you" : `Shared by ${ownerName(doc.ownerId)}`}</p>
                    <div className="document-card-footer">
                      <span><Clock size={13} /> {formatDate(doc.updatedAt)}</span>
                      <span className={`access-pill ${doc.access}`}>{doc.access === "owned" ? "Private" : "Shared"}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="editor-page">
            <div className="editor-heading">
              <div className="editor-title-area">
                <input
                  className="document-title-input"
                  value={title}
                  onChange={(e) => renameDocument(e.target.value)}
                  disabled={permission === "viewer"}
                  aria-label="Document title"
                />
                <div className="document-meta">
                  <span>{permission === "owner" ? "Owned by you" : `Shared by ${ownerName(activeDoc.ownerId)}`}</span>
                  <span className="meta-dot">·</span>
                  <span>{permission === "viewer" ? "View only" : "Editing enabled"}</span>
                </div>
              </div>
              <button className="back-button" onClick={() => { setActiveDoc(null); refreshDocuments(); }}>
                <PanelLeftClose size={16} /> All documents
              </button>
            </div>

            <div className="editor-toolbar">
              {button("Bold", <Bold size={17} />, () => editor?.chain().focus().toggleBold().run(), editor?.isActive("bold"))}
              {button("Italic", <Italic size={17} />, () => editor?.chain().focus().toggleItalic().run(), editor?.isActive("italic"))}
              {button("Underline", <UnderlineIcon size={17} />, () => editor?.chain().focus().toggleUnderline().run(), editor?.isActive("underline"))}
              <div className="toolbar-divider" />
              {button("Heading 1", <Heading1 size={18} />, () => editor?.chain().focus().toggleHeading({ level: 1 }).run(), editor?.isActive("heading", { level: 1 }))}
              {button("Heading 2", <Heading2 size={18} />, () => editor?.chain().focus().toggleHeading({ level: 2 }).run(), editor?.isActive("heading", { level: 2 }))}
              <div className="toolbar-divider" />
              {button("Bulleted list", <List size={18} />, () => editor?.chain().focus().toggleBulletList().run(), editor?.isActive("bulletList"))}
              {button("Numbered list", <ListOrdered size={18} />, () => editor?.chain().focus().toggleOrderedList().run(), editor?.isActive("orderedList"))}
            </div>

            <div className="paper-wrap">
              <div className="paper">
                {editor && <EditorContent editor={editor} />}
              </div>
            </div>
          </section>
        )}
      </main>

      {shareOpen && (
        <div className="modal-backdrop" onClick={() => setShareOpen(false)}>
          <div className="share-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Share document</h2>
                <p>Invite someone to collaborate with you.</p>
              </div>
              <button className="close-button" onClick={() => setShareOpen(false)}><X size={19} /></button>
            </div>
            <label className="field-label">Select a person</label>
            <select className="form-select" value={shareUser} onChange={(e) => setShareUser(e.target.value)}>
              <option value="">Choose a demo user</option>
              {users.filter((u) => u.id !== user?.id).map((u) => (
                <option key={u.id} value={u.id}>{u.name} · {u.email}</option>
              ))}
            </select>
            <label className="field-label">Permission</label>
            <select className="form-select" value={shareRole} onChange={(e) => setShareRole(e.target.value)}>
              <option value="viewer">Viewer — Can read</option>
              <option value="editor">Editor — Can edit</option>
            </select>
            <button className="primary-button full-button" disabled={!shareUser} onClick={shareDocument}>
              <Share2 size={16} /> Share document
            </button>

            <div className="sharing-list-heading">People with access</div>
            <div className="sharing-person">
              <div className="avatar">{user?.name?.charAt(0)}</div>
              <div className="sharing-person-info"><strong>{user?.name} (You)</strong><span>Owner</span></div>
            </div>
            {activeDoc.sharedWith?.map((share) => {
              const person = users.find((u) => u.id === share.userId);
              return (
                <div className="sharing-person" key={share.userId}>
                  <div className="avatar secondary-avatar">{person?.name?.charAt(0) || "U"}</div>
                  <div className="sharing-person-info"><strong>{person?.name}</strong><span>{share.role}</span></div>
                  <button className="remove-access" onClick={() => removeShare(share.userId)} aria-label="Remove access"><X size={15} /></button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {notice && <div className="toast">{notice}</div>}
    </div>
  );
}

export default App;
