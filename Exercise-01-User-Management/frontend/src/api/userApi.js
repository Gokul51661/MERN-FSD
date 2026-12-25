import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/+$/,
  ''
);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export const extractApiError = (error) => {
  if (error.response?.data) {
    const { message, errors } = error.response.data;
    return {
      status: error.response.status,
      message: message || 'Request failed',
      errors: Array.isArray(errors) ? errors : [],
    };
  }

  if (error.code === 'ECONNABORTED') {
    return {
      status: 0,
      message: 'Request timed out. Please verify the backend server is running.',
      errors: [],
    };
  }

  if (error.request) {
    return {
      status: 0,
      message: `Unable to reach the backend server at ${API_BASE_URL}. Please ensure the API server is running and CORS is configured.`,
      errors: [],
    };
  }

  return {
    status: 0,
    message: error.message || 'An unexpected error occurred',
    errors: [],
  };
};

export const userApi = {
  getAllUsers: async (params = {}) => {
    const cleanParams = {};
    if (params.search?.trim()) {
      cleanParams.search = params.search.trim();
    }
    if (params.role && params.role !== 'ALL') {
      cleanParams.role = params.role;
    }
    const response = await apiClient.get('/users', { params: cleanParams });
    return response.data;
  },

  getUserById: async (id) => {
    const response = await apiClient.get(`/users/${id}`);
    return response.data;
  },

  createUser: async (payload) => {
    const response = await apiClient.post('/users', payload);
    return response.data;
  },

  updateUser: async (id, payload) => {
    const response = await apiClient.patch(`/users/${id}`, payload);
    return response.data;
  },

  deleteUser: async (id) => {
    const response = await apiClient.delete(`/users/${id}`);
    return response.data;
  },
};

export default apiClient;
