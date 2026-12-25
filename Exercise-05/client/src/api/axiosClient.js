import axios from 'axios';

const axiosClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let sessionExpiredHandler = null;
let handlingUnauthorized = false;

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = null;
    }
  };
}

export function resetSessionExpiredFlag() {
  handlingUnauthorized = false;
}

function normalizePath(url = '') {
  return String(url).split('?')[0].replace(/^\/+/, '');
}

function isIgnored401(config = {}) {
  if (config.skipAuthRedirect) {
    return true;
  }
  const path = normalizePath(config.url);
  return path === 'auth/login' || path === 'auth/register' || path === 'auth/logout';
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const config = error?.config;

    if (
      status === 401 &&
      !isIgnored401(config) &&
      typeof sessionExpiredHandler === 'function' &&
      !handlingUnauthorized
    ) {
      handlingUnauthorized = true;
      sessionExpiredHandler(error);
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
