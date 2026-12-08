import { TOKEN_STORAGE_KEY } from '../context/AuthContext';

const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '');

function getStoredToken() {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return (
      window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
      window.localStorage.getItem('token') ||
      null
    );
  } catch {
    return null;
  }
}

async function parseErrorMessage(response) {
  try {
    const data = await response.json();
    return data?.message || data?.error || `Request failed with status ${response.status}.`;
  } catch {
    return `Request failed with status ${response.status} (${response.statusText || 'Error'}).`;
  }
}

async function apiRequest(path, { method = 'GET', token, body, skipAuth = false } = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
  };

  if (!skipAuth) {
    const authToken = token || getStoredToken();
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new Error(
      `Unable to connect to the SwiftParcel backend API at ${API_BASE_URL}. Please ensure the backend server is running. (${err.message})`
    );
  }

  if (!response.ok) {
    const serverMessage = await parseErrorMessage(response);
    throw new Error(serverMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

/**
 * Authenticate a user via POST /api/v1/auth/login and return the fresh JWT payload.
 */
export async function loginUser({ email, password }) {
  return apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });
}

/**
 * Fetch the authenticated user's parcels from GET /api/v1/parcels/my.
 */
export async function fetchMyParcels(token) {
  const data = await apiRequest('/api/v1/parcels/my', {
    method: 'GET',
    token,
  });

  if (Array.isArray(data)) {
    return data;
  }
  if (Array.isArray(data?.parcels)) {
    return data.parcels;
  }
  if (Array.isArray(data?.data)) {
    return data.data;
  }
  return [];
}

/**
 * Create a new parcel booking via POST /api/v1/parcels.
 */
export async function createParcelBooking(token, payload) {
  const data = await apiRequest('/api/v1/parcels', {
    method: 'POST',
    token,
    body: payload,
  });

  return data?.parcel || data?.data || data;
}

/**
 * Cancel a booked parcel via PATCH /api/v1/parcels/:trackingId/cancel.
 */
export async function cancelParcelBooking(token, trackingId) {
  const encodedId = encodeURIComponent(trackingId);
  const data = await apiRequest(`/api/v1/parcels/${encodedId}/cancel`, {
    method: 'PATCH',
    token,
  });

  return data?.parcel || data?.data || data;
}
