import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { Search, MessageCircle, CheckCircle, AlertCircle, Loader, RefreshCw, Filter } from 'lucide-react';
import useFeedbackStore, { Feedback } from '../../stores/feedbackStore';
import { toast } from 'react-toastify';

interface ReplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (response: string) => Promise<void>;
  feedback: Feedback;
}

const ReplyModal: React.FC<ReplyModalProps> = ({ isOpen, onClose, onSubmit, feedback }) => {
  const [response, setResponse] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!response.trim()) {
      toast.error('Please enter a response');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(response);
      onClose();
      setResponse('');
    } catch (error) {
      console.error('Failed to send reply:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
        <h2 className="text-xl font-semibold mb-4">Reply to Feedback</h2>
        <div className="mb-4">
          <p className="text-sm text-gray-600">From: {feedback.user.firstName} {feedback.user.lastName}</p>
          <p className="text-sm text-gray-600">Email: {feedback.user.email}</p>
          <p className="mt-2 font-medium">Original Message:</p>
          <p className="text-gray-700 bg-gray-50 p-3 rounded mt-1">{feedback.message}</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Your Response
            </label>
            <textarea
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
              rows={4}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send Reply'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const FeedbackMessages: React.FC = () => {
  const { feedback, isLoading, error, fetchFeedback, markAsRead, sendReply } = useFeedbackStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const handleMarkAsRead = async (feedbackId: string) => {
    try {
      await markAsRead(feedbackId);
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handleReply = (feedback: Feedback) => {
    setSelectedFeedback(feedback);
    setShowReplyModal(true);
  };

  const handleSendReply = async (response: string) => {
    if (!selectedFeedback) return;
    await sendReply(selectedFeedback._id, response);
  };

  const filteredFeedback = feedback.filter(item => {
    const matchesSearch = 
      item.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${item.user.firstName} ${item.user.lastName}`.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = typeFilter === 'all' || item.issueType === typeFilter;
    const matchesPriority = priorityFilter === 'all' || item.priority === priorityFilter;
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    
    return matchesSearch && matchesType && matchesPriority && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-pastelBlue" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <p className="text-red-500 mb-4">{error}</p>
        <Button 
          variant="primary" 
          onClick={fetchFeedback}
          className="inline-flex items-center"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Feedback & Messages</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              Total: {filteredFeedback.length} messages
            </span>
          </div>
        </div>

        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="Search messages..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pastelBlue"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              </div>
              
              <select
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All Types</option>
                <option value="general">General</option>
                <option value="complaint">Complaints</option>
                <option value="suggestion">Suggestions</option>
                <option value="support">Support</option>
              </select>

              <select
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <select
                className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
              </select>

              <Button variant="outline">
                <Filter className="w-5 h-5 mr-2" />
                More Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {filteredFeedback.map((item) => (
            <Card key={item._id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {item.subject}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        item.issueType === 'complaint' ? 'bg-red-100 text-red-800' :
                        item.issueType === 'suggestion' ? 'bg-blue-100 text-blue-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {item.issueType}
                      </span>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        item.priority === 'high' ? 'bg-red-100 text-red-800' :
                        item.priority === 'normal' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {item.priority}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-4">{item.message}</p>
                    {item.response && (
                      <div className="mt-4 pl-4 border-l-2 border-pastelBlue">
                        <p className="text-sm font-medium text-gray-900">Admin Response:</p>
                        <p className="text-sm text-gray-600">{item.response}</p>
                      </div>
                    )}
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>{item.user.firstName} {item.user.lastName}</span>
                      <span>{item.user.email}</span>
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleReply(item)}
                      disabled={item.status === 'replied'}
                    >
                      <MessageCircle className="h-4 w-4 mr-1" />
                      Reply
                    </Button>
                    {item.status === 'pending' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-green-600"
                        onClick={() => handleMarkAsRead(item._id)}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Mark as Read
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {filteredFeedback.length === 0 && (
            <div className="text-center py-12">
              <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No messages found</h3>
              <p className="text-gray-600">
                Try adjusting your filters or search criteria
              </p>
            </div>
          )}
        </div>
      </div>

      {selectedFeedback && (
        <ReplyModal
          isOpen={showReplyModal}
          onClose={() => {
            setShowReplyModal(false);
            setSelectedFeedback(null);
          }}
          onSubmit={handleSendReply}
          feedback={selectedFeedback}
        />
      )}
    </div>
  );
};

export default FeedbackMessages;