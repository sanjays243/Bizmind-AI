import { apiRequest, getAuthToken, setAuthSession, clearAuthSession, getStoredUser } from './api';
import { localUsersStore } from './localUsersStore';

const isOfflineApiError = (err) => Boolean(err?.isApiUnavailable || !err?.status);

const assertPortalRole = (portal, role) => {
  if (portal === 'user' && role === 'admin') {
    const err = new Error('Administrator accounts must sign in through the separate Admin Login portal.');
    err.status = 403;
    throw err;
  }
  if (portal === 'admin' && role !== 'admin') {
    const err = new Error('Access denied. Administrator credentials are required.');
    err.status = 403;
    throw err;
  }
};

export const authService = {
  // Register a new standard user (server always assigns role: "user")
  async register({ firstName, lastName, email, password, phone, businessName, industry }) {
    try {
      const res = await apiRequest('/v1/auth/register', {
        method: 'POST',
        body: { firstName, lastName, email, password, phone, businessName, industry },
      });

      if (res.data?.accessToken && res.data?.user) {
        setAuthSession(res.data.accessToken, res.data.user, res.data.refreshToken);
      }
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      const data = localUsersStore.register({ firstName, lastName, email, password, phone, businessName, industry });
      setAuthSession(data.accessToken, data.user, data.refreshToken);
      return data;
    }
  },

  // Login (returns role: "user" | "admin", optionally enforces separate user/admin portal)
  async login({ email, password, portal }) {
    try {
      const res = await apiRequest('/v1/auth/login', {
        method: 'POST',
        body: { email, password, portal },
      });

      const loggedInUser = res.data?.user;
      assertPortalRole(portal, loggedInUser?.role);

      if (res.data?.accessToken && loggedInUser) {
        setAuthSession(res.data.accessToken, loggedInUser, res.data.refreshToken);
      }
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      const data = localUsersStore.login({ email, password });
      assertPortalRole(portal, data.user?.role);
      setAuthSession(data.accessToken, data.user, data.refreshToken);
      return data;
    }
  },

  // Fetch current user from DB to verify role and status
  async getCurrentUser() {
    try {
      const res = await apiRequest('/v1/auth/me');
      if (res.data?.user) {
        const currentToken = localStorage.getItem('bizmind_token');
        setAuthSession(currentToken, res.data.user);
      }
      return res.data;
    } catch (err) {
      if (isOfflineApiError(err)) {
        const stored = getStoredUser();
        if (stored) return { user: stored };
      }
      throw err;
    }
  },

  // Logout (clears client session immediately; invalidates server refresh token in background)
  async logout() {
    const token = getAuthToken();
    clearAuthSession();

    if (token) {
      apiRequest('/v1/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        keepalive: true,
      }).catch(() => {
        // Ignore network/offline errors after client session is cleared
      });
    }
  },

  getStoredUser,
};
