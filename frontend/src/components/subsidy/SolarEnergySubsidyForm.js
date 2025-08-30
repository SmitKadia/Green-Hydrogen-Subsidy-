import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { solarEnergyAPI } from '../../services/api';
import toast from 'react-hot-toast';

function SolarEnergySubsidyForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    system_type: '',
    capacity_kw: '',
    installation_date: '',
    location_type: '',
    technology_type: '',
    estimated_cost: '',
    purpose: '',
    technical_specifications: '',
    environmental_impact: '',
    legal_clearances: ''
  });

  const systemTypes = [
    'Rooftop Installation',
    'Ground Mounted System',
    'Solar Water Pumping',
    'Street Lighting',
    'Mini Grid System',
    'Solar Thermal'
  ];

  const locationTypes = [
    'Residential',
    'Commercial',
    'Industrial',
    'Agricultural',
    'Public Infrastructure',
    'Highway/Expressway'
  ];

  const technologyTypes = [
    'Monocrystalline Silicon',
    'Polycrystalline Silicon',
    'Thin Film (CdTe)',
    'Thin Film (CIGS)',
    'Bifacial Modules',
    'PERC Technology'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateEstimatedSubsidy = () => {
    const capacity = parseFloat(formData.capacity_kw) || 0;
    const baseSubsidy = capacity * 30000; // ₹30,000 per kW
    
    let totalSubsidy = baseSubsidy;
    
    // System type bonuses
    if (formData.system_type === 'Mini Grid System') {
      totalSubsidy += baseSubsidy * 0.5; // +50% bonus
    } else if (formData.system_type === 'Street Lighting') {
      totalSubsidy += baseSubsidy * 0.4; // +40% bonus
    } else if (formData.system_type === 'Solar Water Pumping') {
      totalSubsidy += baseSubsidy * 0.3; // +30% bonus
    }
    
    // Location type bonuses
    if (formData.location_type === 'Highway/Expressway') {
      totalSubsidy += baseSubsidy * 0.25; // +25% bonus
    } else if (formData.location_type === 'Public Infrastructure') {
      totalSubsidy += baseSubsidy * 0.2; // +20% bonus
    }
    
    // Technology type bonuses
    if (formData.technology_type === 'Bifacial Modules') {
      totalSubsidy += baseSubsidy * 0.15; // +15% bonus
    } else if (formData.technology_type === 'PERC Technology') {
      totalSubsidy += baseSubsidy * 0.1; // +10% bonus
    }
    
    return Math.min(totalSubsidy, 500000); // Cap at ₹5,00,000
  };

  const validateForm = () => {
    if (!formData.system_type) {
      toast.error('Please select system type');
      return false;
    }
    if (!formData.capacity_kw || parseFloat(formData.capacity_kw) < 1) {
      toast.error('Capacity must be at least 1 kW');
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
    if (!formData.technology_type) {
      toast.error('Please select technology type');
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
      const response = await solarEnergyAPI.apply({
        ...formData,
        user_id: user.id,
        estimated_subsidy: calculateEstimatedSubsidy()
      });
      
      if (response.data.success) {
        toast.success('Solar Energy subsidy application submitted successfully!');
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
        <h1 className="text-3xl font-bold text-center text-yellow-800 mb-8">
          Solar Energy Subsidy Application
        </h1>

        {/* Eligibility Requirements */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <h2 className="text-lg font-semibold text-yellow-800 mb-3">Eligibility Requirements</h2>
          <ul className="text-yellow-700 space-y-1 text-sm">
            <li>• Minimum system capacity: 1 kW</li>
            <li>• Installation must be within last 2 years</li>
            <li>• Technical specifications must be provided</li>
            <li>• Legal clearances are mandatory</li>
            <li>• Environmental impact assessment required</li>
          </ul>
        </div>

        {/* Estimated Subsidy Calculator */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h2 className="text-lg font-semibold text-blue-800 mb-3">Estimated Subsidy Calculator</h2>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-blue-700">Base Subsidy: ₹{((parseFloat(formData.capacity_kw) || 0) * 30000).toLocaleString()}</p>
              <p className="text-blue-700">System Type Bonus: {formData.system_type === 'Mini Grid System' ? '+50%' : formData.system_type === 'Street Lighting' ? '+40%' : formData.system_type === 'Solar Water Pumping' ? '+30%' : '0%'}</p>
              <p className="text-blue-700">Location Bonus: {formData.location_type === 'Highway/Expressway' ? '+25%' : formData.location_type === 'Public Infrastructure' ? '+20%' : '0%'}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-blue-800">Total Estimated Subsidy:</p>
              <p className="text-2xl font-bold text-blue-800">₹{estimatedSubsidy.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* System Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                System Type *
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
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                System Capacity (kW) *
              </label>
              <input
                type="number"
                name="capacity_kw"
                value={formData.capacity_kw}
                onChange={handleInputChange}
                min="1"
                step="0.1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="e.g., 5.0"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                required
              >
                <option value="">Select Location Type</option>
                {locationTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Technology Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Technology Type *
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="e.g., 500000"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
              placeholder="Describe the purpose and benefits of this solar installation..."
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
              placeholder="Provide detailed technical specifications including panel efficiency, inverter details, mounting system, etc..."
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
              placeholder="List all required legal clearances, permits, and approvals obtained..."
              required
            />
          </div>

          {/* Submit Button */}
          <div className="flex justify-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-yellow-600 text-white px-8 py-3 rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SolarEnergySubsidyForm;
