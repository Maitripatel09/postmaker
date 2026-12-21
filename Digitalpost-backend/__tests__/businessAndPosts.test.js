const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const postRoutes = require('../src/routes/postRoutes');
const Business = require('../src/models/Business');
const Post = require('../src/models/Post');

test('Business gate & user-wise Post/Draft API isolation', async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

  const userAId = new mongoose.Types.ObjectId().toString();
  const userBId = new mongoose.Types.ObjectId().toString();
  const tokenA = jwt.sign({ id: userAId }, process.env.JWT_SECRET);
  const tokenB = jwt.sign({ id: userBId }, process.env.JWT_SECRET);

  // In-memory mock state for Business.exists & Post CRUD
  const businesses = new Set();
  const posts = new Map();

  const origBusinessExists = Business.exists;
  const origPostCreate = Post.create;
  const origPostFind = Post.find;
  const origPostFindOne = Post.findOne;
  const origPostFindOneAndUpdate = Post.findOneAndUpdate;
  const origPostFindOneAndDelete = Post.findOneAndDelete;

  Business.exists = async ({ userId }) =>
    businesses.has(String(userId)) ? { _id: 'biz_1' } : null;

  Post.create = async doc => {
    const _id = new mongoose.Types.ObjectId().toString();
    const record = { _id, ...doc, createdAt: new Date(), updatedAt: new Date() };
    posts.set(_id, record);
    return { ...record, toObject: () => record };
  };

  Post.find = filter => ({
    sort: () => ({
      lean: async () =>
        Array.from(posts.values()).filter(
          p =>
            String(p.userId) === String(filter.userId) &&
            (!filter.status || p.status === filter.status),
        ),
    }),
  });

  Post.findOne = filter => ({
    lean: async () => {
      const p = posts.get(String(filter._id));
      if (!p || String(p.userId) !== String(filter.userId)) return null;
      return p;
    },
  });

  Post.findOneAndUpdate = (filter, update) => ({
    lean: async () => {
      const p = posts.get(String(filter._id));
      if (!p || String(p.userId) !== String(filter.userId)) return null;
      const updated = { ...p, ...update, updatedAt: new Date() };
      posts.set(String(filter._id), updated);
      return updated;
    },
  });

  Post.findOneAndDelete = async filter => {
    const p = posts.get(String(filter._id));
    if (!p || String(p.userId) !== String(filter.userId)) return null;
    posts.delete(String(filter._id));
    return p;
  };

  const app = express();
  app.use(express.json());
  app.use('/api/posts', postRoutes);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. User A without Business Account is blocked from creating a draft/post
    const blockedRes = await fetch(`${baseUrl}/api/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({ title: 'Draft 1', status: 'draft' }),
    });
    assert.equal(blockedRes.status, 403);
    const blockedJson = await blockedRes.json();
    assert.equal(blockedJson.code, 'BUSINESS_REQUIRED');

    // 2. Register Business Account for User A -> creating draft succeeds
    businesses.add(userAId);
    const createRes = await fetch(`${baseUrl}/api/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        title: 'My Business Draft',
        status: 'draft',
        texts: [{ id: 't1', text: 'Sale 50%' }],
        layers: [{ bgColor: '#FFFFFF', texts: [{ id: 't1', text: 'Sale 50%' }] }],
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    const draftId = created.post._id;
    assert.equal(String(created.post.userId), userAId);

    // 3. User B cannot see or delete User A's draft
    const listBRes = await fetch(`${baseUrl}/api/posts`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(listBRes.status, 200);
    const listB = await listBRes.json();
    assert.equal(listB.posts.length, 0);

    const delBRes = await fetch(`${baseUrl}/api/posts/${draftId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(delBRes.status, 404);

    // 4. User A deletes draft -> permanently removed
    const delARes = await fetch(`${baseUrl}/api/posts/${draftId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    assert.equal(delARes.status, 200);

    const listARes = await fetch(`${baseUrl}/api/posts`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const listA = await listARes.json();
    assert.equal(listA.posts.length, 0);
  } finally {
    server.close();
    Business.exists = origBusinessExists;
    Post.create = origPostCreate;
    Post.find = origPostFind;
    Post.findOne = origPostFindOne;
    Post.findOneAndUpdate = origPostFindOneAndUpdate;
    Post.findOneAndDelete = origPostFindOneAndDelete;
  }
});
