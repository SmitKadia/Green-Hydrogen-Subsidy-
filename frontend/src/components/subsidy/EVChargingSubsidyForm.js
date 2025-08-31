import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { evChargingAPI, paymentAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Zap, Calendar, CreditCard, IndianRupee } from 'lucide-react';

const EVChargingSubsidyForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);
  const [feeDetails, setFeeDetails] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [formData, setFormData] = useState({
    charger_type: '',
    power_rating: '',
    installation_date: '',
    location_type: '',
    connector_type: '',
    estimated_cost: '',
    purpose: ''
  });

  const chargerTypes = [
    { value: 'slow_charger', label: 'Slow Charger (3-7 kW)', bonus: '0%' },
    { value: 'fast_charger', label: 'Fast Charger (22-50 kW)', bonus: '50%' },
    { value: 'ultra_fast_charger', label: 'Ultra-Fast Charger (150-350 kW)', bonus: '100%' },
    { value: 'dc_fast_charger', label: 'DC Fast Charger (50-150 kW)', bonus: '40%' },
    { value: 'wireless_charging', label: 'Wireless Charging', bonus: '30%' },
    { value: 'battery_swapping', label: 'Battery Swapping Station', bonus: '60%' }
  ];

  const powerRanges = [
    { value: '3-7', label: '3-7 kW', bonus: '0%' },
    { value: '8-22', label: '8-22 kW', bonus: '10%' },
    { value: '23-50', label: '23-50 kW', bonus: '20%' },
    { value: '51-150', label: '51-150 kW', bonus: '30%' },
    { value: '151-350', label: '151-350 kW', bonus: '40%' }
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
    { value: 'public_infrastructure', label: 'Public Infrastructure' },
    { value: 'highway', label: 'Highway/Expressway' },
    { value: 'shopping_mall', label: 'Shopping Mall' },
    { value: 'office_complex', label: 'Office Complex' }
  ];

  const locationTypes = [
    { value: 'residential', label: 'Residential', bonus: '0%' },
    { value: 'commercial', label: 'Commercial', bonus: '10%' },
    { value: 'highway', label: 'Highway/Expressway', bonus: '40%' },
    { value: 'public_parking', label: 'Public Parking', bonus: '15%' },
    { value: 'shopping_mall', label: 'Shopping Mall', bonus: '5%' },
    { value: 'office_complex', label: 'Office Complex', bonus: '5%' },
    { value: 'public_infrastructure', label: 'Public Infrastructure', bonus: '20%' }
  ];

  const connectorTypes = [
    { value: 'type2', label: 'Type 2 (Mennekes)', bonus: '0%' },
    { value: 'ccs', label: 'CCS (Combined Charging System)', bonus: '10%' },
    { value: 'chademo', label: 'CHAdeMO', bonus: '5%' },
    { value: 'gbt', label: 'GB/T (China Standard)', bonus: '5%' },
    { value: 'tesla', label: 'Tesla Supercharger', bonus: '15%' },
    { value: 'universal', label: 'Universal Multi-Standard', bonus: '15%' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateFee = async () => {
    if (!formData.charger_type || !formData.power_rating || !formData.installation_date || 
        !formData.location_type || !formData.connector_type || !formData.estimated_cost || !formData.purpose) {
      toast.error('Please fill in all required fields first');
      return;
    }

    setIsCalculatingFee(true);
    try {
      const response = await paymentAPI.calculateFee('ev_charging', formData);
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
      const orderResponse = await paymentAPI.createOrder('ev_charging', formData);
      if (!orderResponse.success) {
        toast.error(orderResponse.error || 'Failed to create payment order');
        return;
      }

      const options = {
        key: 'rzp_test_YourTestKeyId', // Replace with your actual Razorpay key
        amount: orderResponse.amount,
        currency: orderResponse.currency,
        name: 'Subsidy Application Fee',
        description: 'EV Charging Subsidy Application Processing Fee',
        order_id: orderResponse.order_id,
        handler: async function (response) {
          try {
            // Verify payment
            const verifyResponse = await paymentAPI.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              subsidy_type: 'ev_charging',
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Zap className="w-12 h-12 text-blue-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-800">EV Charging Subsidy</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Apply for EV Charging subsidy with simple dropdown selections. 
            No complex validations - just select and submit!
          </p>
        </div>

        {/* Application Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Application Form</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Charger Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Charger Type <span className="text-red-500">*</span>
              </label>
              <select
                name="charger_type"
                value={formData.charger_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Charger Type</option>
                {chargerTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Power Rating */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Power Rating (kW) <span className="text-red-500">*</span>
              </label>
              <select
                name="power_rating"
                value={formData.power_rating}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Power Range</option>
                {powerRanges.map(range => (
                  <option key={range.value} value={range.value}>
                    {range.label} (Bonus: {range.bonus})
                  </option>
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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

            {/* Connector Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Connector Type <span className="text-red-500">*</span>
              </label>
              <select
                name="connector_type"
                value={formData.connector_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Connector Type</option>
                {connectorTypes.map(type => (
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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

export default EVChargingSubsidyForm;
