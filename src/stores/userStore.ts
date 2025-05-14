import { create } from 'zustand';
import api from '../utils/api';
import { toast } from 'react-toastify';
import { User } from '../types';

interface UserMetrics {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  newUsersThisMonth: number;
  averageOrdersPerUser: number;
}

interface UserState {
  users: User[];
  metrics: UserMetrics;
  isLoading: boolean;
  error: string | null;
  fetchUsers: () => Promise<void>;
  fetchUserMetrics: () => Promise<void>;
  updateUserRole: (userId: string, role: string) => Promise<void>;
  updateUserStatus: (userId: string, isActive: boolean) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  resetPassword: (userId: string) => Promise<void>;
  sendEmailToUser: (userId: string, subject: string, message: string) => Promise<void>;
}

const useUserStore = create<UserState>((set) => ({
  users: [],
  metrics: {
    totalUsers: 0,
    activeUsers: 0,
    suspendedUsers: 0,
    newUsersThisMonth: 0,
    averageOrdersPerUser: 0
  },
  isLoading: false,
  error: null,

  fetchUsers: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/admin/users');
      set({ users: response.data, isLoading: false });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch users';
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
    }
  },

  fetchUserMetrics: async () => {
    try {
      const response = await api.get('/admin/users/metrics');
      set({ metrics: response.data });
    } catch (err) {
      console.error('Failed to fetch user metrics:', err);
    }
  },

  updateUserRole: async (userId: string, role: string) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role });
      const response = await api.get('/admin/users');
      set({ users: response.data });
      toast.success('User role updated successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update user role';
      toast.error(errorMessage);
      throw err;
    }
  },

  updateUserStatus: async (userId: string, isActive: boolean) => {
    try {
      await api.put(`/admin/users/${userId}/status`, { isActive });
      const response = await api.get('/admin/users');
      set({ users: response.data });
      toast.success(`User ${isActive ? 'activated' : 'suspended'} successfully`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update user status';
      toast.error(errorMessage);
      throw err;
    }
  },

  deleteUser: async (userId: string) => {
    try {
      await api.delete(`/admin/users/${userId}`);
      const response = await api.get('/admin/users');
      set({ users: response.data });
      toast.success('User deleted successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete user';
      toast.error(errorMessage);
      throw err;
    }
  },

  resetPassword: async (userId: string) => {
    try {
      await api.post(`/admin/users/${userId}/reset-password`);
      toast.success('Password reset email sent to user');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reset password';
      toast.error(errorMessage);
      throw err;
    }
  },

  sendEmailToUser: async (userId: string, subject: string, message: string) => {
    try {
      await api.post(`/admin/users/${userId}/email`, { subject, message });
      toast.success('Email sent successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send email';
      toast.error(errorMessage);
      throw err;
    }
  }
}));

export default useUserStore;