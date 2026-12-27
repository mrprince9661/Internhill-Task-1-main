const API_BASE = '/api';

class ApiService {
  constructor() {
    this.accessToken = localStorage.getItem('auth_access_token') || null;
    this.refreshToken = localStorage.getItem('auth_refresh_token') || null;
    this.isRefreshing = false;
    this.refreshSubscribers = [];
  }

  setTokens(accessToken, refreshToken) {
    this.accessToken = accessToken;
    if (accessToken) {
      localStorage.setItem('auth_access_token', accessToken);
    } else {
      localStorage.removeItem('auth_access_token');
    }

    if (refreshToken !== undefined) {
      this.refreshToken = refreshToken;
      if (refreshToken) {
        localStorage.setItem('auth_refresh_token', refreshToken);
      } else {
        localStorage.removeItem('auth_refresh_token');
      }
    }
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem('auth_access_token');
    localStorage.removeItem('auth_refresh_token');
    localStorage.removeItem('auth_user');
  }

  onRefreshed(token) {
    this.refreshSubscribers.forEach((callback) => callback(token));
    this.refreshSubscribers = [];
  }

  addRefreshSubscriber(callback) {
    this.refreshSubscribers.push(callback);
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (this.accessToken && !headers.Authorization) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    const config = {
      ...options,
      headers
    };

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json().catch(() => ({}));

      // If token expired, try to refresh
      if (response.status === 401 && data.code === 'TOKEN_EXPIRED' && this.refreshToken) {
        if (!this.isRefreshing) {
          this.isRefreshing = true;
          try {
            const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refreshToken: this.refreshToken })
            });
            const refreshData = await refreshRes.json();

            if (refreshRes.ok && refreshData.success && refreshData.accessToken) {
              this.setTokens(refreshData.accessToken);
              this.isRefreshing = false;
              this.onRefreshed(refreshData.accessToken);

              // Retry original request
              headers.Authorization = `Bearer ${refreshData.accessToken}`;
              const retryRes = await fetch(url, { ...config, headers });
              return await retryRes.json();
            } else {
              this.clearTokens();
              this.isRefreshing = false;
              window.dispatchEvent(new CustomEvent('auth:session_expired'));
              throw new Error('Session expired. Please log in again.');
            }
          } catch (refreshErr) {
            this.clearTokens();
            this.isRefreshing = false;
            window.dispatchEvent(new CustomEvent('auth:session_expired'));
            throw refreshErr;
          }
        }

        // Wait for token refresh to finish
        const retryToken = await new Promise((resolve) => this.addRefreshSubscriber(resolve));
        headers.Authorization = `Bearer ${retryToken}`;
        const retryRes = await fetch(url, { ...config, headers });
        return await retryRes.json();
      }

      if (!response.ok) {
        const errorMsg = data.error || `Request failed with status ${response.status}`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.data = data;
        throw error;
      }

      return data;
    } catch (err) {
      throw err;
    }
  }

  // Auth Endpoints
  login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: credentials
    });
  }

  register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: userData
    });
  }

  refresh() {
    return this.request('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: this.refreshToken }
    });
  }

  logout() {
    return this.request('/auth/logout', {
      method: 'POST',
      body: { refreshToken: this.refreshToken }
    });
  }

  getMe() {
    return this.request('/auth/me');
  }

  // User Profile & Security Endpoints
  updateProfile(profileData) {
    return this.request('/user/profile', {
      method: 'PUT',
      body: profileData
    });
  }

  changePassword(passwords) {
    return this.request('/user/change-password', {
      method: 'PUT',
      body: passwords
    });
  }

  getActivityLogs() {
    return this.request('/user/activity');
  }

  getSessions() {
    return this.request('/user/sessions');
  }

  revokeSession(sessionId) {
    return this.request(`/user/sessions/${sessionId}`, {
      method: 'DELETE'
    });
  }

  // Admin Endpoints
  getAdminStats() {
    return this.request('/admin/stats');
  }

  getAdminUsers() {
    return this.request('/admin/users');
  }

  updateUserRole(userId, role) {
    return this.request(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: { role }
    });
  }

  updateUserStatus(userId, is_active) {
    return this.request(`/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: { is_active }
    });
  }

  deleteUser(userId) {
    return this.request(`/admin/users/${userId}`, {
      method: 'DELETE'
    });
  }

  getAdminLogs() {
    return this.request('/admin/logs');
  }
}

export const api = new ApiService();
export default api;
