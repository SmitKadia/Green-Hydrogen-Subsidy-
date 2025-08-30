import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { wasteToEnergyAPI } from '../../services/api';
import toast from 'react-hot-toast';

function WasteToEnergySubsidyForm() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    technology_type: '',
    processing_capacity: '',
    installation_date: '',
    waste_type: '',
    energy_output: '',
    estimated_cost: '',
    purpose: '',
    technical_specifications: '',
    environmental_impact: '',
    legal_clearances: ''
  });

  const technologyTypes = [
    'Plasma Arc Gasification',
    'Pyrolysis',
    'Anaerobic Digestion',
    'Incineration',
    'Gasification',
    'Biomass Combustion',
    'Landfill Gas Recovery'
  ];

  const wasteTypes = [
    'Municipal Solid Waste',
    'Biomedical Waste',
    'Agricultural Waste',
    'Industrial Waste',
    'Construction & Demolition',
    'Organic Waste',
    'Mixed Waste'
  ];

  const energyOutputs = [
    'Electricity Generation',
    'Heat Production',
    'Biogas Production',
    'Biofuel Production',
    'Combined Heat & Power',
    'Steam Generation'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateEstimatedSubsidy = () => {
    const capacity = parseFloat(formData.processing_capacity) || 0;
    const baseSubsidy = capacity * 40000; // ₹40,000 per ton/day
    
    let totalSubsidy = baseSubsidy;
    
    // Technology type bonuses
    if (formData.technology_type === 'Plasma Arc Gasification') {
      totalSubsidy += baseSubsidy * 0.6; // +60% bonus
    } else if (formData.technology_type === 'Pyrolysis') {
      totalSubsidy += baseSubsidy * 0.5; // +50% bonus
    } else if (formData.technology_type === 'Anaerobic Digestion') {
      totalSubsidy += baseSubsidy * 0.3; // +30% bonus
    }
    
    // Waste type bonuses
    if (formData.waste_type === 'Biomedical Waste') {
      totalSubsidy += baseSubsidy * 0.4; // +40% bonus
    } else if (formData.waste_type === 'Agricultural Waste') {
      totalSubsidy += baseSubsidy * 0.3; // +30% bonus
    } else if (formData.waste_type === 'Municipal Solid Waste') {
      totalSubsidy += baseSubsidy * 0.2; // +20% bonus
    }
    
    // Energy output bonuses
    if (formData.energy_output === 'Combined Heat & Power') {
      totalSubsidy += baseSubsidy * 0.25; // +25% bonus
    } else if (formData.energy_output === 'Biogas Production') {
      totalSubsidy += baseSubsidy * 0.2; // +20% bonus
    }
    
    return Math.min(totalSubsidy, 800000); // Cap at ₹8,00,000
  };

  const validateForm = () => {
    if (!formData.technology_type) {
      toast.error('Please select technology type');
      return false;
    }
    if (!formData.processing_capacity || parseFloat(formData.processing_capacity) < 5) {
      toast.error('Processing capacity must be at least 5 tons/day');
      return false;
    }
    if (!formData.installation_date) {
      toast.error('Please select installation date');
      return false;
    }
    if (!formData.waste_type) {
      toast.error('Please select waste type');
      return false;
    }
    if (!formData.energy_output) {
      toast.error('Please select energy output type');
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
      const response = await wasteToEnergyAPI.apply({
        ...formData,
        user_id: user.id,
        estimated_subsidy: calculateEstimatedSubsidy()
      });
      
      if (response.data.success) {
        toast.success('Waste to Energy subsidy application submitted successfully!');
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
        <h1 className="text-3xl font-bold text-center text-purple-800 mb-8">
          Waste to Energy Subsidy Application
        </h1>

        {/* Eligibility Requirements */}
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-6">
          <h2 className="text-lg font-semibold text-purple-800 mb-3">Eligibility Requirements</h2>
          <ul className="text-purple-700 space-y-1 text-sm">
            <li>• Minimum processing capacity: 5 tons/day</li>
            <li>• Installation must be within last 3 years</li>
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
              <p className="text-green-700">Base Subsidy: ₹{((parseFloat(formData.processing_capacity) || 0) * 40000).toLocaleString()}</p>
              <p className="text-green-700">Technology Bonus: {formData.technology_type === 'Plasma Arc Gasification' ? '+60%' : formData.technology_type === 'Pyrolysis' ? '+50%' : formData.technology_type === 'Anaerobic Digestion' ? '+30%' : '0%'}</p>
              <p className="text-green-700">Waste Type Bonus: {formData.waste_type === 'Biomedical Waste' ? '+40%' : formData.waste_type === 'Agricultural Waste' ? '+30%' : formData.waste_type === 'Municipal Solid Waste' ? '+20%' : '0%'}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold text-green-800">Total Estimated Subsidy:</p>
              <p className="text-2xl font-bold text-green-800">₹{estimatedSubsidy.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Technology Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Technology Type *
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
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Processing Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Processing Capacity (tons/day) *
              </label>
              <input
                type="number"
                name="processing_capacity"
                value={formData.processing_capacity}
                onChange={handleInputChange}
                min="5"
                step="0.1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="e.g., 10.0"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            {/* Waste Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Waste Type *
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
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Energy Output */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Energy Output Type *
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                placeholder="e.g., 800000"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Describe the purpose and benefits of this waste to energy installation..."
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="Provide detailed technical specifications including technology details, processing capacity, energy output, safety features, etc..."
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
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
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="List all required legal clearances, permits, and approvals obtained..."
              required
            />
          </div>

          {/* Submit Button */}
          <div className="flex justify-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-purple-600 text-white px-8 py-3 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-lg font-semibold"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default WasteToEnergySubsidyForm;
