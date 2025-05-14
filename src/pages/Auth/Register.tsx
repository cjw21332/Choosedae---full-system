import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, IceCream } from 'lucide-react';
import SuccessModal from '../../components/ui/SuccessModal';

const barangays = [
  "Alicia", "Amihan", "Apolonio Samson", "Aurora", "Baesa", "Bagbag", "Bagong Lipunan ng Crame",
  "Bagong Pag-asa", "Bagong Silangan", "Bagumbayan", "Bahay Toro", "Balingasa", "Balong Bato",
  "Batasan Hills", "Bayanihan", "Blue Ridge A", "Blue Ridge B", "Botocan", "Bungad", "Camp Aguinaldo",
  "Capri", "Central", "Claro", "Commonwealth", "Culiat", "Damar", "Damayan", "Damayang Lagi",
  "Del Monte", "Dioquino Zobel", "Don Manuel", "Doña Imelda", "Doña Josefa", "East Kamias",
  "East Triangle", "Escopa I", "Escopa II", "Escopa III", "Escopa IV", "Fairview", "Greater Lagro",
  "Gulod", "Holy Spirit", "Horseshoe", "Immaculate Concepcion", "Kaligayahan", "Kalusugan",
  "Kamuning", "Katipunan", "Kaunlaran", "Kristong Hari", "Krus na Ligas", "Laging Handa",
  "Libis", "Lourdes", "Loyola Heights", "Maharlika", "Malaya", "Mangga", "Manresa", "Mariana",
  "Mariblo", "Marilag", "Masagana", "Masambong", "Matandang Balara", "Milagrosa", "N. S. Amoranto",
  "Nagkaisang Nayon", "Nayong Kanluran", "New Era", "North Fairview", "Novaliches Proper",
  "Obrero", "Old Capitol Site", "Paang Bundok", "Pag-ibig sa Nayon", "Paligsahan", "Paltok",
  "Pansol", "Paraiso", "Pasong Putik Proper", "Pasong Tamo", "Phil-Am", "Pinagkaisahan",
  "Project 6", "Quirino 2-A", "Quirino 2-B", "Quirino 2-C", "Quirino 3-A", "Ramon Magsaysay",
  "Roxas", "Sacred Heart", "Saint Ignatius", "Saint Peter", "Salvacion", "San Agustin",
  "San Antonio", "San Bartolome", "San Isidro", "San Isidro Labrador", "San Jose", "San Martin de Porres",
  "San Roque", "San Vicente", "Sangandaan", "Santa Cruz", "Santa Lucia", "Santa Monica",
  "Santa Teresita", "Santo Cristo", "Santo Domingo", "Santo Niño", "Santol", "Sauyo",
  "Sienna", "Sikatuna Village", "Silangan", "Socorro", "South Triangle", "Tagumpay",
  "Talayan", "Talipapa", "Tandang Sora", "Tatalon", "Teachers Village East",
  "Teachers Village West", "U.P. Campus", "U.P. Village", "Ugong Norte", "Unang Sigaw",
  "Valencia", "Vasra", "Veterans Village", "Villa Maria Clara", "West Kamias", "West Triangle",
  "White Plains"
];

const Register: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    street: '',
    barangay: '',
    city: 'Quezon City',
    province: 'Metro Manila',
    zipCode: '',
    birthday: '',
    referralCode: '',
    agreeToTerms: false
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const { register, error, clearError } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (error) {
      clearError();
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^\+?[\d\s-]{10,}$/.test(formData.phone.trim())) {
      newErrors.phone = 'Invalid phone number format';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.street) newErrors.street = 'Street address is required';
    if (!formData.barangay) newErrors.barangay = 'Barangay is required';
    if (!formData.zipCode) newErrors.zipCode = 'ZIP code is required';

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the Terms and Privacy Policy';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      try {
        await register(
          formData.firstName,
          formData.lastName,
          formData.email,
          formData.password,
          {
            phone: formData.phone,
            address: {
              street: formData.street,
              barangay: formData.barangay,
              city: formData.city,
              province: formData.province,
              zipCode: formData.zipCode
            },
            birthday: formData.birthday || undefined,
            referralCode: formData.referralCode || undefined
          }
        );
        setShowSuccessModal(true);
      } catch (err) {
        console.error('Registration error:', err);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pastelBlue/5 to-pastelPink/5 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <Link to="/" className="inline-flex flex-col items-center group">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-pastelBlue to-pastelPink rounded-full blur-lg opacity-50 group-hover:opacity-75 transition-opacity"></div>
              <div className="relative bg-white p-3 rounded-full shadow-lg">
                <IceCream className="h-12 w-12 text-pastelPink group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <span className="mt-4 text-2xl font-semibold bg-gradient-to-r from-pastelBlue to-pastelPink bg-clip-text text-transparent">
              Join Choosedae
            </span>
          </Link>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Create your account</h2>
          <p className="mt-2 text-sm text-gray-600">
            Join us and create your perfect ice cream experience
          </p>
        </div>
        
        <Card className="backdrop-blur-sm bg-white/80">
          <CardContent className="p-8">
            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-500 rounded-lg text-sm">
                {error}
              </div>
            )}
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="First Name"
                  type="text"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  error={errors.firstName}
                  placeholder="Juan"
                  required
                  className="bg-white/50"
                />
                
                <Input
                  label="Last Name"
                  type="text"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  error={errors.lastName}
                  placeholder="Dela Cruz"
                  required
                  className="bg-white/50"
                />
              </div>

              <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                placeholder="juan@example.com"
                required
                className="bg-white/50"
              />

              <Input
                label="Phone Number"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                error={errors.phone}
                placeholder="+63 917 123 4567"
                required
                className="bg-white/50"
              />

              <div className="relative">
                <Input
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={errors.password}
                  placeholder="••••••••"
                  required
                  className="bg-white/50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-9 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              <div className="relative">
                <Input
                  label="Confirm Password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  error={errors.confirmPassword}
                  placeholder="••••••••"
                  required
                  className="bg-white/50"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2 top-9 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              <div className="space-y-4">
                <Input
                  label="Street Address"
                  type="text"
                  name="street"
                  value={formData.street}
                  onChange={handleChange}
                  error={errors.street}
                  placeholder="123 Example Street"
                  required
                  className="bg-white/50"
                />

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Barangay
                  </label>
                  <select
                    name="barangay"
                    value={formData.barangay}
                    onChange={handleChange}
                    className={`w-full border border-gray-300 rounded-lg px-3 py-2 bg-white/50 focus:outline-none focus:border-pastelBlue focus:ring focus:ring-pastelBlue/20 ${
                      errors.barangay ? 'border-red-500' : ''
                    }`}
                    required
                  >
                    <option value="">Select Barangay</option>
                    {barangays.map(barangay => (
                      <option key={barangay} value={barangay}>
                        {barangay}
                      </option>
                    ))}
                  </select>
                  {errors.barangay && (
                    <p className="mt-1 text-sm text-red-500">{errors.barangay}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="City"
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    disabled
                    required
                    className="bg-gray-50"
                  />

                  <Input
                    label="Province"
                    type="text"
                    name="province"
                    value={formData.province}
                    onChange={handleChange}
                    disabled
                    required
                    className="bg-gray-50"
                  />
                </div>

                <Input
                  label="ZIP/Postal Code"
                  type="text"
                  name="zipCode"
                  value={formData.zipCode}
                  onChange={handleChange}
                  error={errors.zipCode}
                  placeholder="1100"
                  required
                  className="bg-white/50"
                />
              </div>

              <Input
                label="Birthday (Optional)"
                type="date"
                name="birthday"
                value={formData.birthday}
                onChange={handleChange}
                error={errors.birthday}
                className="bg-white/50"
              />

              <Input
                label="Referral Code (Optional)"
                type="text"
                name="referralCode"
                value={formData.referralCode}
                onChange={handleChange}
                error={errors.referralCode}
                placeholder="Enter referral code"
                className="bg-white/50"
              />

              <div className="flex items-center">
                <input
                  id="agreeToTerms"
                  name="agreeToTerms"
                  type="checkbox"
                  checked={formData.agreeToTerms}
                  onChange={handleChange}
                  className="h-4 w-4 text-pastelBlue border-gray-300 rounded focus:ring-pastelBlue/20"
                />
                <label htmlFor="agreeToTerms" className="ml-2 block text-sm text-gray-900">
                  I agree to the{' '}
                  <Link to="/terms" className="font-medium text-pastelBlue hover:text-blue-500">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="font-medium text-pastelBlue hover:text-blue-500">
                    Privacy Policy
                  </Link>
                </label>
              </div>
              {errors.agreeToTerms && (
                <p className="mt-1 text-sm text-red-500">{errors.agreeToTerms}</p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                className="bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500 transform transition-all duration-300 hover:scale-105"
              >
                Create Account
              </Button>

              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Already have an account?{' '}
                  <Link to="/login" className="font-medium text-pastelBlue hover:text-blue-500 transition-colors">
                    Sign in
                  </Link>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
          navigate('/login');
        }}
        title="Registration Successful!"
        message="Your account has been created successfully. You can now log in with your credentials."
      />
    </div>
  );
};

export default Register;