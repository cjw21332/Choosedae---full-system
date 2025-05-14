import { create } from 'zustand';
import api from '../utils/api';
import { toast } from 'react-toastify';

export interface Feedback {
  _id: string;
  userId: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  subject: string;
  message: string;
  issueType: string;
  priority: string;
  status: string;
  createdAt: string;
  response?: string;
}

interface FeedbackState {
  feedback: Feedback[];
  isLoading: boolean;
  error: string | null;
  fetchFeedback: () => Promise<void>;
  submitFeedback: (data: {
    message: string;
    issueType: string;
    subject?: string;
    priority?: string;
  }) => Promise<void>;
  markAsRead: (feedbackId: string) => Promise<void>;
  sendReply: (feedbackId: string, response: string) => Promise<void>;
}

const useFeedbackStore = create<FeedbackState>((set) => ({
  feedback: [],
  isLoading: false,
  error: null,

  fetchFeedback: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/admin/feedback');
      set({ feedback: response.data, isLoading: false });
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to fetch feedback';
      console.error('Error fetching feedback:', error);
      set({ error, isLoading: false });
      throw error;
    }
  },

  submitFeedback: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await api.post('/feedback/submit', data);
      set({ isLoading: false });
      toast.success('Feedback submitted successfully');
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to submit feedback';
      set({ error, isLoading: false });
      throw error;
    }
  },

  markAsRead: async (feedbackId: string) => {
    try {
      await api.put(`/admin/feedback/${feedbackId}/status`, { status: 'read' });
      const response = await api.get('/admin/feedback');
      set({ feedback: response.data });
      toast.success('Feedback marked as read');
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to update feedback status';
      toast.error(error);
      throw error;
    }
  },

  sendReply: async (feedbackId: string, response: string) => {
    try {
      await api.post(`/admin/feedback/${feedbackId}/reply`, { response });
      const updatedFeedback = await api.get('/admin/feedback');
      set({ feedback: updatedFeedback.data });
      toast.success('Reply sent successfully');
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Failed to send reply';
      toast.error(error);
      throw error;
    }
  },
}));

export default useFeedbackStore;