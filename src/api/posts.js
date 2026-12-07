import API from './api';

// All posts (?status=draft|published)
export const getPosts = async (userId, status) => {
  const query = status ? `?status=${status}` : '';
  const response = await API.get(`/posts?userId=${userId}${query}`);
  return response.data;
};

// Single post
export const getPost = async (userId, id) => {
  const response = await API.get(`/posts/${id}?userId=${userId}`);
  return response.data;
};

// Create post
export const createPost = async (userId, data) => {
  const response = await API.post('/posts', { ...data, userId });
  return response.data;
};

// Update post
export const updatePost = async (userId, id, data) => {
  const response = await API.put(`/posts/${id}?userId=${userId}`, {
    ...data,
    userId,
  });
  return response.data;
};

// Delete post
export const deletePost = async (userId, id) => {
  const response = await API.delete(`/posts/${id}?userId=${userId}`);
  return response.data;
};
