
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const crypto = require("crypto");
const path = require("path");
const fs = require("fs");
const store = require("./store");

const app = express();
const PORT = process.env.PORT || 4000;
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
}));
app.use(express.json({ limit: "2mb" }));

const newId = () => crypto.randomUUID();

function getUser(req) {
  const data = store.read();
  return data.users.find((u) => u.id === req.headers["x-user-id"]);
}

function canRead(doc, userId) {
  return doc.ownerId === userId ||
    doc.sharedWith.some((share) => share.userId === userId);
}

function canEdit(doc, userId) {
  return doc.ownerId === userId ||
    doc.sharedWith.some(
      (share) => share.userId === userId && share.role === "editor"
    );
}

function requireUser(req, res, next) {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: "Select a valid demo user." });
  req.user = user;
  next();
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Draftly API" });
});

app.get("/api/users", (req, res) => {
  res.json(store.read().users);
});

app.use("/api", requireUser);

app.get("/api/documents", (req, res) => {
  const data = store.read();
  const documents = data.documents
    .filter((doc) => canRead(doc, req.user.id))
    .map((doc) => ({
      ...doc,
      access: doc.ownerId === req.user.id ? "owned" : "shared",
    }))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  res.json(documents);
});

app.post("/api/documents", (req, res) => {
  const title = String(req.body.title || "Untitled document").trim();
  if (!title || title.length > 120) {
    return res.status(400).json({ error: "Title must be 1–120 characters." });
  }

  const data = store.read();
  const now = new Date().toISOString();

  const doc = {
    id: newId(),
    title,
    content: req.body.content || "<p></p>",
    ownerId: req.user.id,
    sharedWith: [],
    createdAt: now,
    updatedAt: now,
  };

  data.documents.push(doc);
  store.write(data);
  res.status(201).json(doc);
});

app.get("/api/documents/:id", (req, res) => {
  const doc = store.read().documents.find((d) => d.id === req.params.id);

  if (!doc || !canRead(doc, req.user.id)) {
    return res.status(404).json({ error: "Document not found." });
  }

  res.json({
    ...doc,
    permission: doc.ownerId === req.user.id
      ? "owner"
      : doc.sharedWith.find((s) => s.userId === req.user.id)?.role,
  });
});

app.put("/api/documents/:id", (req, res) => {
  const data = store.read();
  const doc = data.documents.find((d) => d.id === req.params.id);

  if (!doc || !canEdit(doc, req.user.id)) {
    return res.status(403).json({ error: "You cannot edit this document." });
  }

  if (req.body.title !== undefined) {
    const title = String(req.body.title).trim();
    if (!title || title.length > 120) {
      return res.status(400).json({ error: "Invalid document title." });
    }
    doc.title = title;
  }

  if (req.body.content !== undefined) {
    if (typeof req.body.content !== "string" || req.body.content.length > 1000000) {
      return res.status(400).json({ error: "Invalid document content." });
    }
    doc.content = req.body.content;
  }

  doc.updatedAt = new Date().toISOString();
  store.write(data);
  res.json(doc);
});

app.post("/api/documents/:id/share", (req, res) => {
  const data = store.read();
  const doc = data.documents.find((d) => d.id === req.params.id);

  if (!doc || doc.ownerId !== req.user.id) {
    return res.status(403).json({ error: "Only the owner can manage sharing." });
  }

  const { userId, role = "viewer" } = req.body;

  if (!["viewer", "editor"].includes(role)) {
    return res.status(400).json({ error: "Invalid sharing role." });
  }

  const target = data.users.find((u) => u.id === userId);

  if (!target || target.id === req.user.id) {
    return res.status(400).json({ error: "Choose another valid user." });
  }

  const existing = doc.sharedWith.find((s) => s.userId === userId);

  if (existing) {
    existing.role = role;
  } else {
    doc.sharedWith.push({ userId, role });
  }

  doc.updatedAt = new Date().toISOString();
  store.write(data);
  res.json(doc);
});

app.delete("/api/documents/:id/share/:userId", (req, res) => {
  const data = store.read();
  const doc = data.documents.find((d) => d.id === req.params.id);

  if (!doc || doc.ownerId !== req.user.id) {
    return res.status(403).json({ error: "Only the owner can manage sharing." });
  }

  doc.sharedWith = doc.sharedWith.filter(
    (s) => s.userId !== req.params.userId
  );

  doc.updatedAt = new Date().toISOString();
  store.write(data);
  res.json(doc);
});

app.post("/api/import", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Choose a file to import." });
  }

  const ext = path.extname(req.file.originalname).toLowerCase();

  if (![".txt", ".md"].includes(ext)) {
    return res.status(400).json({ error: "Only TXT and Markdown files are supported." });
  }

  const content = req.file.buffer.toString("utf8");

  if (content.includes("\u0000")) {
    return res.status(400).json({ error: "Invalid text file." });
  }

  const title = path.basename(req.file.originalname, ext).slice(0, 120);
  const escaped = content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const html = escaped
    .split(/\r?\n/)
    .map((line) => line.trim() ? `<p>${line}</p>` : "<p></p>")
    .join("");

  const data = store.read();
  const now = new Date().toISOString();

  const doc = {
    id: newId(),
    title: title || "Imported document",
    content: html,
    ownerId: req.user.id,
    sharedWith: [],
    createdAt: now,
    updatedAt: now,
  };

  data.documents.push(doc);
  store.write(data);
  res.status(201).json(doc);
});

app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: "File must be smaller than 2 MB." });
  }
  res.status(500).json({ error: "Something went wrong." });
});

app.use(express.static(path.join(__dirname, "../client/dist")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../client/dist/index.html"));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Draftly API running on port ${PORT}`);
  });
}

module.exports = app;
