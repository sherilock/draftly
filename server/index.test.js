
const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("./index");

test("Draftly collaboration permissions", async (t) => {
  let documentId;

  await t.test("Owner creates a document", async () => {
    const response = await request(app)
      .post("/api/documents")
      .set("x-user-id", "user_1")
      .send({
        title: `Collaboration Test ${Date.now()}`,
        content: "<p>Original content</p>"
      });

    assert.equal(response.status, 201);
    documentId = response.body.id;
    assert.ok(documentId);
  });

  await t.test("Owner shares document with Alex as Editor", async () => {
    const response = await request(app)
      .post(`/api/documents/${documentId}/share`)
      .set("x-user-id", "user_1")
      .send({
        userId: "user_2",
        role: "editor"
      });

    assert.equal(response.status, 200);
  });

  await t.test("Alex can read and edit as Editor", async () => {
    const readResponse = await request(app)
      .get(`/api/documents/${documentId}`)
      .set("x-user-id", "user_2");

    assert.equal(readResponse.status, 200);
    assert.equal(readResponse.body.permission, "editor");

    const editResponse = await request(app)
      .put(`/api/documents/${documentId}`)
      .set("x-user-id", "user_2")
      .send({
        content: "<p>Edited by Alex</p>"
      });

    assert.equal(editResponse.status, 200);
    assert.equal(editResponse.body.content, "<p>Edited by Alex</p>");
  });

  await t.test("Owner shares document with Sarah as Viewer", async () => {
    const response = await request(app)
      .post(`/api/documents/${documentId}/share`)
      .set("x-user-id", "user_1")
      .send({
        userId: "user_3",
        role: "viewer"
      });

    assert.equal(response.status, 200);
  });

  await t.test("Sarah can read as Viewer", async () => {
    const response = await request(app)
      .get(`/api/documents/${documentId}`)
      .set("x-user-id", "user_3");

    assert.equal(response.status, 200);
    assert.equal(response.body.permission, "viewer");
  });

  await t.test("Sarah cannot edit as Viewer", async () => {
    const response = await request(app)
      .put(`/api/documents/${documentId}`)
      .set("x-user-id", "user_3")
      .send({
        content: "<p>Unauthorized edit</p>"
      });

    assert.equal(response.status, 403);
    assert.equal(
      response.body.error,
      "You cannot edit this document."
    );
  });

  await t.test("Editor cannot manage sharing permissions", async () => {
    const response = await request(app)
      .post(`/api/documents/${documentId}/share`)
      .set("x-user-id", "user_2")
      .send({
        userId: "user_3",
        role: "editor"
      });

    assert.equal(response.status, 403);
  });

  await t.test("Editor cannot remove another user's access", async () => {
    const response = await request(app)
      .delete(`/api/documents/${documentId}/share/user_3`)
      .set("x-user-id", "user_2");

    assert.equal(response.status, 403);
  });

  await t.test("Owner can manage sharing permissions", async () => {
    const response = await request(app)
      .delete(`/api/documents/${documentId}/share/user_2`)
      .set("x-user-id", "user_1");

    assert.equal(response.status, 200);
    assert.equal(
      response.body.sharedWith.some(
        (share) => share.userId === "user_2"
      ),
      false
    );
  });
});
