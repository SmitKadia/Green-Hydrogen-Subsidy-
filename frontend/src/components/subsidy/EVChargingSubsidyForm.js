import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { evChargingAPI } from '../../services/api';
import toast from 'react-hot-toast';

function EVChargingSubsidyForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    charger_type: '',
    power_rating: '',
    installation_date: '',
    location_type: '',
    connector_type: '',
    estimated_cost: '',
    purpose: '',
    technical_specifications: '',
    environmental_impact: '',
    legal_clearances: ''
  });

  const chargerTypes = [
    'Slow Charger (3-7 kW)',
    'Fast Charger (22-50 kW)',
    'Ultra-Fast Charger (150-350 kW)',
    'DC Fast Charger (50-150 kW)',
    'Wireless Charging',
    'Battery Swapping Station'
  ];

  const locationTypes = [
    'Residential',
    'Commercial',
    'Highway/Expressway',
    'Public Parking',
    'Shopping Mall',
    'Office Complex',
    'Public Infrastructure'
  ];

  const connectorTypes = [
    'Type 2 (Mennekes)',
    'CCS (Combined Charging System)',
    'CHAdeMO',
    'GB/T (China Standard)',
    'Tesla Supercharger',
    'Universal Multi-Standard'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateEstimatedSubsidy = () => {
    const power = parseFloat(formData.power_rating) || 0;
    const baseSubsidy = power * 25000; // ₹25,000 per kW
    
    let totalSubsidy = baseSubsidy;
    
    // Charger type bonuses
    if (formData.charger_type === 'Ultra-Fast Charger (150-350 kW)') {
      totalSubsidy += baseSubsidy * 1.0; // +100% bonus
    } else if (formData.charger_type === 'Fast Charger (22-50 kW)') {
      totalSubsidy += baseSubsidy * 0.5; // +50% bonus
    } else if (formData.charger_type === 'DC Fast Charger (50-150 kW)') {
      totalSubsidy += baseSubsidy * 0.4; // +40% bonus
    }
    
    // Location type bonuses
    if (formData.location_type === 'Highway/Expressway') {
      totalSubsidy += baseSubsidy * 0.4; // +40% bonus
    } else if (formData.location_type === 'Public Infrastructure') {
      totalSubsidy += baseSubsidy * 0.2; // +20% bonus
    }
    
    // Connector type bonuses
    if (formData.connector_type === 'Universal Multi-Standard') {
      totalSubsidy += baseSubsidy * 0.15; // +15% bonus
    } else if (formData.connector_type === 'CCS (Combined Charging System)') {
      totalSubsidy += baseSubsidy * 0.1; // +10% bonus
    }
    
    return Math.min(totalSubsidy, 300000); // Cap at ₹3,00,000
  };

  const validateForm = () => {
    if (!formData.charger_type) {
      toast.error('Please select charger type');
      return false;
    }
    if (!formData.power_rating || parseFloat(formData.power_rating) < 3) {
      toast.error('Power rating must be at least 3 kW');
      return false;
    }
    if (!formData.installation_date) {
      toast.error('Please select installation date');
      return false;
    }
    if (!formData.location_type) {
      toast.error('Please select location type');
      return false;
    }
    if (!formData.connector_type) {
      toast.error('Please select connector type');
      return false;
    }
    if (!formData.estimated_cost || parseFloat(formData.estimated_cost) <= 0) {
      toast.error('Please enter valid estimated cost');
      return false;
    }
    if (!formData.purpose.trim()) {
      toast.error('Please describe the purpose');
      return false;
    }
    if (!formData.technical_specifications.trim()) {
      toast.error('Please provide technical specifications');
      return false;
    }
    if (!formData.environmental_impact.trim()) {
      toast.error('Please describe environmental impact');
      return false;
    }
    if (!formData.legal_clearances.trim()) {
      toast.error('Please provide legal clearance details');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    try {
      const response = await evChargingAPI.apply({
        ...formData,
        user_id: user.id,
        estimated_subsidy: calculateEstimatedSubsidy()
      });
      
      if (response.data.success) {
        toast.success('EV Charging Infrastructure subsidy application submitted successfully!');
        navigate('/dashboard');
      } else {
        toast.error(response.data.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Error submitting application:', error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else if (error.message === 'Network Error') {
        toast.error('Network error. Please check your connection.');
      } else {
        toast.error('Failed to submit application. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const estimatedSubsidy = calculateEstimatedSubsidy();

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-center text-blue-800 mb-8">
          EV Charging Infrastructure Subsidy Application
        </h1>

        {/* Eligibility Requirements */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h2 className="text-lg font-semibold text-blue-800 mb-3">Eligibility Requirements</h2>
          <ul className="text-blue-700 space-y-1 text-sm">
            <li>• Minimum power rating: 3 kW</li>
            <li>• Installation must be within last 2 years</li>
            <li>• Technical specifications must be provided</li>
            <li>• Legal clearances are mandatory</li>
            <li>• Environmental impact assessment required</li>
          </ul>
        </div>

        {/* Estimated Subsidy Calculator */}
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <h2 className="text-lg font-semibold text-green-800 mb-3">Estimated Subsidy Calculator</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-green-700">Base Subsidy: ₹{((parseFloat(formData.power_rating) || 0) * 25000).toLocaleString()}</p>
              <p className="text-green-700">Charger Type Bonus: {formData.charger_type === 'Ultra-Fast Charger (150-350 kW)' ? '+100%' : formData.charger_type === 'Fast Charger (22-50 kW)' ? '+50%' : formData.charger_type === 'DC Fast Charger (50-150 kW)' ? '+40%' : '0%'}</p>
              <p className="text-green-700">Location Bonus: {formData.location_type === 'Highway/Expressway' ? '+40%' : formData.location_type === 'Public Infrastructure' ? '+20%' : '0%'}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-green-800">Total Estimated Subsidy:</p>
              <p className="text-2xl font-bold text-green-800">₹{estimatedSubsidy.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Charger Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Charger Type *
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
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Power Rating */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Power Rating (kW) *
              </label>
              <input
                type="number"
                name="power_rating"
                value={formData.power_rating}
                onChange={handleInputChange}
                min="3"
                step="0.1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 50.0"
                required
              />
            </div>

            {/* Installation Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Installation Date *
              </label>
              <input
                type="date"
                name="installation_date"
                value={formData.installation_date}
                onChange={handleInputChange}
                max={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Location Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location Type *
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
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Connector Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Connector Type *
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
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Estimated Cost */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estimated Cost (₹) *
              </label>
              <input
                type="number"
                name="estimated_cost"
                value={formData.estimated_cost}
                onChange={handleInputChange}
                min="0"
                step="1000"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., 300000"
                required
              />
            </div>
          </div>

          {/* Purpose */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Purpose of Installation *
            </label>
            <textarea
              name="purpose"
              value={formData.purpose}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe the purpose and benefits of this EV charging installation..."
              required
            />
          </div>

          {/* Technical Specifications */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Technical Specifications *
            </label>
            <textarea
              name="technical_specifications"
              value={formData.technical_specifications}
              onChange={handleInputChange}
              rows="4"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Provide detailed technical specifications including power ratings, connector types, safety features, etc..."
              required
            />
          </div>

          {/* Environmental Impact */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Environmental Impact Assessment *
            </label>
            <textarea
              name="environmental_impact"
              value={formData.environmental_impact}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe the environmental benefits and any potential impacts..."
              required
            />
          </div>

          {/* Legal Clearances */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Legal Clearances & Permissions *
            </label>
            <textarea
              name="legal_clearances"
              value={formData.legal_clearances}
              onChange={handleInputChange}
              rows="3"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="List all required legal clearances, permits, and approvals obtained..."
              required
            />
          </div>

          {/* Submit Button */}
          <div className="flex justify-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EVChargingSubsidyForm;
