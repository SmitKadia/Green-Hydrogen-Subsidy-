import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { wasteToEnergyAPI, paymentAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Recycle, Calendar, CreditCard, IndianRupee } from 'lucide-react';

const WasteToEnergySubsidyForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);
  const [feeDetails, setFeeDetails] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [formData, setFormData] = useState({
    technology_type: '',
    processing_capacity: '',
    installation_date: '',
    waste_type: '',
    energy_output: '',
    estimated_cost: '',
    purpose: ''
  });

  const technologyTypes = [
    { value: 'plasma_arc', label: 'Plasma Arc Gasification', bonus: '60%' },
    { value: 'pyrolysis', label: 'Pyrolysis', bonus: '50%' },
    { value: 'anaerobic_digestion', label: 'Anaerobic Digestion', bonus: '30%' },
    { value: 'incineration', label: 'Incineration', bonus: '20%' },
    { value: 'gasification', label: 'Gasification', bonus: '25%' },
    { value: 'biomass_combustion', label: 'Biomass Combustion', bonus: '15%' },
    { value: 'landfill_gas', label: 'Landfill Gas Recovery', bonus: '10%' }
  ];

  const capacityRanges = [
    { value: '1-10', label: '1-10 tons/day', bonus: '0%' },
    { value: '11-50', label: '11-50 tons/day', bonus: '10%' },
    { value: '51-100', label: '51-100 tons/day', bonus: '20%' },
    { value: '101-500', label: '101-500 tons/day', bonus: '30%' },
    { value: '500+', label: '500+ tons/day', bonus: '40%' }
  ];

  const costRanges = [
    { value: '1000000-5000000', label: '₹10L - ₹50L', bonus: '0%' },
    { value: '5000001-20000000', label: '₹50L - ₹2Cr', bonus: '5%' },
    { value: '20000001-50000000', label: '₹2Cr - ₹5Cr', bonus: '10%' },
    { value: '50000001+', label: '₹5Cr+', bonus: '15%' }
  ];

  const purposeOptions = [
    { value: 'waste_management', label: 'Waste Management' },
    { value: 'energy_generation', label: 'Energy Generation' },
    { value: 'environmental_protection', label: 'Environmental Protection' },
    { value: 'renewable_energy', label: 'Renewable Energy Production' },
    { value: 'circular_economy', label: 'Circular Economy Initiative' }
  ];

  const wasteTypes = [
    { value: 'municipal', label: 'Municipal Solid Waste', bonus: '20%' },
    { value: 'biomedical', label: 'Biomedical Waste', bonus: '40%' },
    { value: 'agricultural', label: 'Agricultural Waste', bonus: '30%' },
    { value: 'industrial', label: 'Industrial Waste', bonus: '25%' },
    { value: 'construction', label: 'Construction & Demolition', bonus: '15%' },
    { value: 'organic', label: 'Organic Waste', bonus: '20%' },
    { value: 'mixed', label: 'Mixed Waste', bonus: '10%' }
  ];

  const energyOutputs = [
    { value: 'electricity', label: 'Electricity Generation', bonus: '0%' },
    { value: 'heat', label: 'Heat Production', bonus: '10%' },
    { value: 'biogas', label: 'Biogas Production', bonus: '20%' },
    { value: 'biofuel', label: 'Biofuel Production', bonus: '15%' },
    { value: 'combined_heat_power', label: 'Combined Heat & Power', bonus: '25%' },
    { value: 'steam', label: 'Steam Generation', bonus: '5%' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateFee = async () => {
    if (!formData.technology_type || !formData.processing_capacity || !formData.installation_date || 
        !formData.waste_type || !formData.energy_output || !formData.estimated_cost || !formData.purpose) {
      toast.error('Please fill in all required fields first');
      return;
    }

    setIsCalculatingFee(true);
    try {
      const response = await paymentAPI.calculateFee('waste_to_energy', formData);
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
      const orderResponse = await paymentAPI.createOrder('waste_to_energy', formData);
      if (!orderResponse.success) {
        toast.error(orderResponse.error || 'Failed to create payment order');
        return;
      }

      const options = {
        key: 'rzp_test_YourTestKeyId', // Replace with your actual Razorpay key
        amount: orderResponse.amount,
        currency: orderResponse.currency,
        name: 'Subsidy Application Fee',
        description: 'Waste to Energy Subsidy Application Processing Fee',
        order_id: orderResponse.order_id,
        handler: async function (response) {
          try {
            // Verify payment
            const verifyResponse = await paymentAPI.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              subsidy_type: 'waste_to_energy',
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Recycle className="w-12 h-12 text-purple-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-800">Waste to Energy Subsidy</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Apply for Waste to Energy subsidy with simple dropdown selections. 
            No complex validations - just select and submit!
          </p>
        </div>

        {/* Application Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Application Form</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Technology Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Technology Type <span className="text-red-500">*</span>
              </label>
              <select
                name="technology_type"
                value={formData.technology_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="">Select Technology Type</option>
                {technologyTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Processing Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Processing Capacity (tons/day) <span className="text-red-500">*</span>
              </label>
              <select
                name="processing_capacity"
                value={formData.processing_capacity}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="">Select Capacity Range</option>
                {capacityRanges.map(range => (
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            {/* Waste Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Waste Type <span className="text-red-500">*</span>
              </label>
              <select
                name="waste_type"
                value={formData.waste_type}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="">Select Waste Type</option>
                {wasteTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Energy Output */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Energy Output <span className="text-red-500">*</span>
              </label>
              <select
                name="energy_output"
                value={formData.energy_output}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="">Select Energy Output</option>
                {energyOutputs.map(type => (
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                className="w-full bg-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-purple-700 focus:ring-4 focus:ring-purple-200 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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

export default WasteToEnergySubsidyForm;
