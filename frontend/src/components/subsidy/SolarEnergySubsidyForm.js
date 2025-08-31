import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { solarEnergyAPI, paymentAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Sun, Calendar, CreditCard, IndianRupee } from 'lucide-react';

const SolarEnergySubsidyForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);
  const [feeDetails, setFeeDetails] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [formData, setFormData] = useState({
    system_type: '',
    capacity_kw: '',
    installation_date: '',
    location_type: '',
    technology_type: '',
    estimated_cost: '',
    purpose: ''
  });

  const systemTypes = [
    { value: 'rooftop', label: 'Rooftop Installation', bonus: '0%' },
    { value: 'ground_mounted', label: 'Ground Mounted System', bonus: '10%' },
    { value: 'solar_pumping', label: 'Solar Water Pumping', bonus: '30%' },
    { value: 'street_lighting', label: 'Street Lighting', bonus: '40%' },
    { value: 'mini_grid', label: 'Mini Grid System', bonus: '50%' },
    { value: 'solar_thermal', label: 'Solar Thermal', bonus: '20%' }
  ];

  const capacityRanges = [
    { value: '1-5', label: '1-5 kW', bonus: '0%' },
    { value: '6-10', label: '6-10 kW', bonus: '5%' },
    { value: '11-25', label: '11-25 kW', bonus: '10%' },
    { value: '26-50', label: '26-50 kW', bonus: '15%' },
    { value: '50+', label: '50+ kW', bonus: '20%' }
  ];

  const costRanges = [
    { value: '50000-100000', label: '₹50K - ₹1L', bonus: '0%' },
    { value: '100001-250000', label: '₹1L - ₹2.5L', bonus: '5%' },
    { value: '250001-500000', label: '₹2.5L - ₹5L', bonus: '10%' },
    { value: '500001+', label: '₹5L+', bonus: '15%' }
  ];

  const purposeOptions = [
    { value: 'residential', label: 'Residential Use' },
    { value: 'commercial', label: 'Commercial Use' },
    { value: 'industrial', label: 'Industrial Use' },
    { value: 'agricultural', label: 'Agricultural Use' },
    { value: 'public_infrastructure', label: 'Public Infrastructure' }
  ];

  const locationTypes = [
    { value: 'residential', label: 'Residential', bonus: '0%' },
    { value: 'commercial', label: 'Commercial', bonus: '5%' },
    { value: 'industrial', label: 'Industrial', bonus: '10%' },
    { value: 'agricultural', label: 'Agricultural', bonus: '15%' },
    { value: 'public_infrastructure', label: 'Public Infrastructure', bonus: '20%' },
    { value: 'highway', label: 'Highway/Expressway', bonus: '25%' }
  ];

  const technologyTypes = [
    { value: 'monocrystalline', label: 'Monocrystalline Silicon', bonus: '0%' },
    { value: 'polycrystalline', label: 'Polycrystalline Silicon', bonus: '5%' },
    { value: 'thin_film_cdte', label: 'Thin Film (CdTe)', bonus: '10%' },
    { value: 'thin_film_cigs', label: 'Thin Film (CIGS)', bonus: '10%' },
    { value: 'bifacial', label: 'Bifacial Modules', bonus: '15%' },
    { value: 'perc', label: 'PERC Technology', bonus: '10%' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateFee = async () => {
    if (!formData.system_type || !formData.capacity_kw || !formData.installation_date || 
        !formData.location_type || !formData.technology_type || !formData.estimated_cost || !formData.purpose) {
      toast.error('Please fill in all required fields first');
      return;
    }

    setIsCalculatingFee(true);
    try {
      const response = await paymentAPI.calculateFee('solar_energy', formData);
      if (response.success) {
        setFeeDetails(response.fee_details);
        setShowPaymentModal(true);
      } else {
        toast.error(response.error || 'Failed to calculate fee');
      }
    } catch (error) {
      console.error('Error calculating fee:', error);
      toast.error('Failed to calculate application fee');
    } finally {
      setIsCalculatingFee(false);
    }
  };

  const handlePayment = async () => {
    if (!feeDetails) return;

    try {
      // Create Razorpay order
      const orderResponse = await paymentAPI.createOrder('solar_energy', formData);
      if (!orderResponse.success) {
        toast.error(orderResponse.error || 'Failed to create payment order');
        return;
      }

      const options = {
        key: 'rzp_test_YourTestKeyId', // Replace with your actual Razorpay key
        amount: orderResponse.amount,
        currency: orderResponse.currency,
        name: 'Subsidy Application Fee',
        description: 'Solar Energy Subsidy Application Processing Fee',
        order_id: orderResponse.order_id,
        handler: async function (response) {
          try {
            // Verify payment
            const verifyResponse = await paymentAPI.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              subsidy_type: 'solar_energy',
              form_data: formData
            });

            if (verifyResponse.success) {
              toast.success(verifyResponse.message);
        navigate('/dashboard');
      } else {
              toast.error(verifyResponse.error || 'Payment verification failed');
      }
    } catch (error) {
            console.error('Payment verification error:', error);
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        theme: {
          color: '#3B82F6'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Failed to initiate payment');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    calculateFee();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-orange-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Sun className="w-12 h-12 text-yellow-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-800">Solar Energy Subsidy</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Apply for Solar Energy subsidy with simple dropdown selections. 
            No complex validations - just select and submit!
          </p>
        </div>

        {/* Application Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Application Form</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
            {/* System Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                System Type <span className="text-red-500">*</span>
              </label>
              <select
                name="system_type"
                value={formData.system_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select System Type</option>
                {systemTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* System Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                System Capacity (kW) <span className="text-red-500">*</span>
              </label>
              <select
                name="capacity_kw"
                value={formData.capacity_kw}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select Capacity Range</option>
                {capacityRanges.map(range => (
                  <option key={range.value} value={range.value}>{range.label}</option>
                ))}
              </select>
            </div>

            {/* Installation Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Installation Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="installation_date"
                value={formData.installation_date}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              />
            </div>

            {/* Location Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Type <span className="text-red-500">*</span>
              </label>
              <select
                name="location_type"
                value={formData.location_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select Location Type</option>
                {locationTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Technology Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Technology Type <span className="text-red-500">*</span>
              </label>
              <select
                name="technology_type"
                value={formData.technology_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select Technology</option>
                {technologyTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Estimated Cost */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estimated Cost (₹) <span className="text-red-500">*</span>
              </label>
              <select
                name="estimated_cost"
                value={formData.estimated_cost}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select Cost Range</option>
                {costRanges.map(range => (
                  <option key={range.value} value={range.value}>{range.label}</option>
                ))}
              </select>
          </div>

          {/* Purpose */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
                Purpose of Installation <span className="text-red-500">*</span>
            </label>
              <select
              name="purpose"
              value={formData.purpose}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
              required
              >
                <option value="">Select Purpose</option>
                {purposeOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
          </div>

          {/* Submit Button */}
            <div className="pt-6">
            <button
              type="submit"
              disabled={isSubmitting}
                className="w-full bg-yellow-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-yellow-700 focus:ring-4 focus:ring-yellow-200 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
}

export default SolarEnergySubsidyForm;
