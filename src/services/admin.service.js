import { apiRequest } from './api';
import { localUsersStore } from './localUsersStore';

const isOfflineApiError = (err) => Boolean(err?.isApiUnavailable || !err?.status);

export const adminService = {
  // 1. Overview Dashboard Summary
  async getDashboardSummary() {
    try {
      const res = await apiRequest('/admin/dashboard/summary');
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.getSummaryStats();
    }
  },

  // 2. Analytics
  async getUserGrowth(months = 6) {
    try {
      const res = await apiRequest(`/admin/analytics/user-growth?months=${months}`);
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.getUserGrowth(months);
    }
  },

  async getBusinessCategories() {
    try {
      const res = await apiRequest('/admin/analytics/business-categories');
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.getBusinessCategories();
    }
  },

  async getActivityLogs(page = 1, limit = 20, filters = {}) {
    try {
      const params = new URLSearchParams({ page, limit, ...filters });
      const res = await apiRequest(`/admin/analytics/activity?${params.toString()}`);
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.getActivityLogs(page, limit);
    }
  },

  // 3. Business Management
  async getBusinesses(params = {}) {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await apiRequest(`/admin/businesses?${query}`);
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.listBusinesses(params);
    }
  },

  async getBusinessById(id) {
    try {
      const res = await apiRequest(`/admin/businesses/${id}`);
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.getBusinessById(id);
    }
  },

  async createBusiness(businessData) {
    try {
      const res = await apiRequest('/admin/businesses', {
        method: 'POST',
        body: businessData,
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.createBusiness(businessData);
    }
  },

  async updateBusiness(id, businessData) {
    try {
      const res = await apiRequest(`/admin/businesses/${id}`, {
        method: 'PUT',
        body: businessData,
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.updateBusiness(id, businessData);
    }
  },

  async updateBusinessStatus(id, { status, isFeatured }) {
    try {
      const res = await apiRequest(`/admin/businesses/${id}/status`, {
        method: 'PATCH',
        body: { status, isFeatured },
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.updateBusiness(id, { status, isFeatured });
    }
  },

  async deleteBusiness(id) {
    try {
      const res = await apiRequest(`/admin/businesses/${id}`, {
        method: 'DELETE',
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.deleteBusiness(id);
    }
  },

  // 4. User Management
  async getUsers(params = {}) {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await apiRequest(`/admin/users?${query}`);
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.listUsers(params);
    }
  },

  async getUserById(id) {
    try {
      const res = await apiRequest(`/admin/users/${id}`);
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.getUserById(id);
    }
  },

  async updateUserStatus(id, isActive) {
    try {
      const res = await apiRequest(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: { isActive },
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.updateUserStatus(id, isActive);
    }
  },

  async updateUserRole(id, role) {
    try {
      const res = await apiRequest(`/admin/users/${id}/role`, {
        method: 'PATCH',
        body: { role },
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.updateUserRole(id, role);
    }
  },

  // 5. Categories Management
  async getCategories() {
    try {
      const res = await apiRequest('/admin/categories');
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return localUsersStore.listCategories();
    }
  },

  async createCategory(categoryData) {
    try {
      const res = await apiRequest('/admin/categories', {
        method: 'POST',
        body: categoryData,
      });
      return res.data;
    } catch (err) {
      if (!isOfflineApiError(err)) throw err;
      return { category: { _id: `cat-${Date.now()}`, ...categoryData } };
    }
  },
};
