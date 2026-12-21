const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/requireAuth');
const requireBusiness = require('../middleware/requireBusiness');

const {
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
} = require('../controllers/postController');

router.use(requireAuth);

router.get('/', listPosts);
router.post('/', createPost);
router.get('/:id', getPost);
router.put('/:id', updatePost);
router.delete('/:id', deletePost);

module.exports = router;