import axios from "axios";

const axiosClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;
let isHandlingUnauthorized = false;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

export function resetUnauthorizedFlag() {
  isHandlingUnauthorized = false;
}

function getRequestPath(url = "") {
  return String(url).split("?")[0].replace(/^\/+/, "");
}

function shouldIgnoreUnauthorized(config = {}) {
  if (config.skipAuthRedirect) {
    return true;
  }

  const path = getRequestPath(config.url);
  return (
    path === "auth/login" ||
    path === "auth/register" ||
    path === "auth/logout"
  );
}

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const config = error?.config;

    if (
      status === 401 &&
      !shouldIgnoreUnauthorized(config) &&
      typeof unauthorizedHandler === "function" &&
      !isHandlingUnauthorized
    ) {
      isHandlingUnauthorized = true;
      unauthorizedHandler(error);
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
