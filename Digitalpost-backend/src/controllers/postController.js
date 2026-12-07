const mongoose = require('mongoose');
const Post = require('../models/Post');

const allowedFields = [
  'title',
  'description',
  'type',
  'imageUrl',
  'templateId',
  'texts',
  'background',
  'frameId',
  'frames',
  'watermark',
  'stickers',
  'images',
  'audio',
  'layers',
  'status',
];

function cleanPayload(body = {}) {
  const result = {};

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      result[field] = body[field];
    }
  }

  if (typeof result.title === 'string') result.title = result.title.trim();
  if (typeof result.description === 'string') result.description = result.description.trim();
  if (typeof result.imageUrl === 'string') result.imageUrl = result.imageUrl.trim();
  if (typeof result.templateId === 'string') result.templateId = result.templateId.trim();
  if (typeof result.frameId === 'string') result.frameId = result.frameId.trim();
  if (typeof result.background === 'string') result.background = result.background.trim();

  return result;
}

function validId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function getUserId(req) {
  return (
    req.params.userId ||
    req.query.userId ||
    (req.body && req.body.userId)
  );
}

function validUserId(userId) {
  return (
    typeof userId === 'string' &&
    mongoose.Types.ObjectId.isValid(userId)
  );
}

// GET ALL POSTS FOR A USER (?status=draft|published)
exports.listPosts = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    const filter = { userId };
    if (req.query.status) filter.status = req.query.status;

    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: posts.length,
      posts,
    });
  } catch (error) {
    console.error('List posts error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not load posts',
    });
  }
};

// GET SINGLE POST
exports.getPost = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID',
      });
    }

    const post = await Post.findOne({ _id: id, userId }).lean();

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    return res.status(200).json({ success: true, post });
  } catch (error) {
    console.error('Get post error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not load post',
    });
  }
};

// CREATE POST
exports.createPost = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    const data = cleanPayload(req.body || {});

    if (typeof data.title !== 'string' || !data.title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'title is required',
      });
    }

    const post = await Post.create({
      ...data,
      title: data.title.trim(),
      userId,
    });

    return res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post,
    });
  } catch (error) {
    console.error('Create post error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Could not create post',
    });
  }
};

// UPDATE POST
exports.updatePost = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID',
      });
    }

    const data = cleanPayload(req.body || {});

    if (data.title !== undefined && !data.title) {
      return res.status(400).json({
        success: false,
        message: 'title cannot be empty',
      });
    }

    const post = await Post.findOneAndUpdate(
      { _id: id, userId },
      { $set: data },
      { new: true, runValidators: true },
    );

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Post updated successfully',
      post,
    });
  } catch (error) {
    console.error('Update post error:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Could not update post',
    });
  }
};

// DELETE POST
exports.deletePost = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!validUserId(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid userId is required',
      });
    }

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID',
      });
    }

    const post = await Post.findOneAndDelete({ _id: id, userId });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    console.error('Delete post error:', error);

    return res.status(500).json({
      success: false,
      message: 'Could not delete post',
    });
  }
};