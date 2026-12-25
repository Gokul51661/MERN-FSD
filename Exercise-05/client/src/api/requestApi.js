import axiosClient from './axiosClient';

export async function createDraftRequest(payload) {
  const response = await axiosClient.post('/requests', payload);
  return response.data;
}

export async function getMyRequests() {
  const response = await axiosClient.get('/requests/my');
  return response.data;
}

export async function getAllRequests() {
  const response = await axiosClient.get('/requests');
  return response.data;
}

export async function getRequestById(id) {
  const response = await axiosClient.get(`/requests/${encodeURIComponent(id)}`);
  return response.data;
}

export async function updateDraftRequest(id, payload) {
  const response = await axiosClient.patch(
    `/requests/${encodeURIComponent(id)}`,
    payload
  );
  return response.data;
}

export async function submitDraftRequest(id) {
  const response = await axiosClient.patch(
    `/requests/${encodeURIComponent(id)}/submit`
  );
  return response.data;
}

export async function discardDraftRequest(id) {
  const response = await axiosClient.delete(`/requests/${encodeURIComponent(id)}`);
  return response.data;
}

export async function cancelRequest(id) {
  const response = await axiosClient.patch(
    `/requests/${encodeURIComponent(id)}/cancel`
  );
  return response.data;
}

export async function decideRequestStatus(id, payload) {
  const response = await axiosClient.patch(
    `/requests/${encodeURIComponent(id)}/status`,
    payload
  );
  return response.data;
}
