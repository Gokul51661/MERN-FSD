import axiosClient from "./axiosClient";

export async function registerUser(payload) {
  const response = await axiosClient.post("/auth/register", payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await axiosClient.post("/auth/login", payload);
  return response.data;
}

export async function getCurrentUser(options = {}) {
  const config = options.skipAuthRedirect ? { skipAuthRedirect: true } : undefined;
  const response = await axiosClient.get("/auth/me", config);
  return response.data;
}

export async function logoutUser() {
  const response = await axiosClient.post("/auth/logout");
  return response.data;
}
