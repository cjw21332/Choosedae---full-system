import React, { useState } from 'react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { MessageSquare, Loader } from 'lucide-react';
import useFeedbackStore from '../../stores/feedbackStore';
import { toast } from 'react-toastify';
import SuccessModal from '../../components/ui/SuccessModal';

const Contact: React.FC = () => {
  const { user } = useAuth();
  const { submitFeedback, isLoading } = useFeedbackStore();
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const [formData, setFormData] = useState({
    name: user ? `${user.firstName} ${user.lastName}` : '',
    email: user?.email || '',
    subject: '',
    issueType: 'general',
    message: '',
    priority: 'normal'
  });

  const issueTypes = [
    { value: 'general', label: 'General Inquiry' },
    { value: 'order', label: 'Order Issue' },
    { value: 'product', label: 'Product Feedback' },
    { value: 'suggestion', label: 'Suggestion' },
    { value: 'complaint', label: 'Complaint' }
  ];

  const priorities = [
    { value: 'low', label: 'Low' },
    { value: 'normal', label: 'Normal' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' }
  ];

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.message.trim()) {
      toast.error('Please enter a message');
      return;
    }
    
    try {
      await submitFeedback({
        subject: formData.subject,
        message: formData.message,
        issueType: formData.issueType,
        priority: formData.priority
      });
      
      setShowSuccessModal(true);
      
      // Reset form
      setFormData(prev => ({
        ...prev,
        subject: '',
        issueType: 'general',
        message: '',
        priority: 'normal'
      }));
      
    } catch (error) {
      // Error handling is done in the store
      console.error('Error submitting feedback:', error);
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <MessageSquare className="h-12 w-12 text-pastelBlue mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900">Contact & Feedback</h1>
          <p className="text-gray-600 mt-2">
            We'd love to hear from you! Send us your questions, suggestions, or concerns.
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  disabled
                />
                <Input
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  disabled
                />
              </div>

              <Input
                label="Subject"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="Brief description of your inquiry"
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Issue Type
                  </label>
                  <select
                    name="issueType"
                    value={formData.issueType}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                    required
                  >
                    {issueTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleChange}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                    required
                  >
                    {priorities.map(priority => (
                      <option key={priority.value} value={priority.value}>
                        {priority.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message
                </label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  rows={5}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                  placeholder="Please provide details about your inquiry..."
                  required
                ></textarea>
              </div>

              <Button 
                type="submit" 
                variant="primary" 
                fullWidth
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Message'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Other Ways to Reach Us</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900">Customer Service</h3>
                <p className="text-sm text-gray-600">
                  Phone: +63 2 8888 8888
                  <br />
                  Email: support@choosedae.com
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <h3 className="font-medium text-gray-900">Business Hours</h3>
                <p className="text-sm text-gray-600">
                  Monday - Sunday
                  <br />
                  10:00 AM - 9:00 PM
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Thank You!"
        message="Your message has been sent successfully. Our team will review it shortly."
      />
    </div>
  );
};

export default Contact;