import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { hydrogenPlantAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { 
  Factory, 
  Zap, 
  Calendar, 
  MapPin, 
  FileText, 
  Shield, 
  CheckCircle,
  AlertCircle,
  XCircle,
  Calculator,
  TrendingUp
} from 'lucide-react';

const HydrogenPlantSubsidyForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [realTimeValidation, setRealTimeValidation] = useState({});
  const [estimatedSubsidy, setEstimatedSubsidy] = useState(0);

  const [formData, setFormData] = useState({
    plant_capacity: '',
    technology_type: '',
    project_cost: '',
    installation_date: '',
    purpose: '',
    location: '',
    technical_specifications: '',
    environmental_impact: '',
    legal_clearances: ''
  });

  const systemTypes = [
    { value: 'alkaline_electrolysis', label: 'Alkaline Electrolysis', bonus: '0%' },
    { value: 'pem_electrolysis', label: 'PEM Electrolysis', bonus: '15%' },
    { value: 'solid_oxide_electrolysis', label: 'Solid Oxide Electrolysis', bonus: '20%' }
  ];

  const locationTypes = [
    { value: 'urban', label: 'Urban Area', bonus: '0%' },
    { value: 'rural', label: 'Rural Area', bonus: '10%' },
    { value: 'industrial', label: 'Industrial Zone', bonus: '5%' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Real-time validation
    validateField(name, value);
    
    // Calculate estimated subsidy in real-time
    if (['plant_capacity', 'technology_type', 'project_cost', 'location'].includes(name)) {
      calculateEstimatedSubsidy();
    }
  };

  const validateField = (fieldName, value) => {
    const errors = {};
    
    switch (fieldName) {
      case 'plant_capacity':
        if (!value) {
          errors[fieldName] = 'Plant capacity is required';
        } else if (isNaN(value) || parseFloat(value) < 1 || parseFloat(value) > 1000) {
          errors[fieldName] = 'Plant capacity must be between 1-1000 MW';
        }
        break;
        
      case 'technology_type':
        if (!value) {
          errors[fieldName] = 'Technology type is required';
        }
        break;
        
      case 'project_cost':
        if (!value) {
          errors[fieldName] = 'Project cost is required';
        } else if (isNaN(value) || parseFloat(value) < 1000000) {
          errors[fieldName] = 'Project cost must be at least ₹10,00,000';
        }
        break;
        
      case 'installation_date':
        if (!value) {
          errors[fieldName] = 'Installation date is required';
        } else {
          const selectedDate = new Date(value);
          const today = new Date();
          if (selectedDate <= today) {
            errors[fieldName] = 'Installation date must be in the future';
          }
        }
        break;
        
      case 'purpose':
        if (!value) {
          errors[fieldName] = 'Purpose is required';
        } else if (value.length < 20) {
          errors[fieldName] = 'Purpose must be at least 20 characters';
        }
        break;
        
      case 'location':
        if (!value) {
          errors[fieldName] = 'Location is required';
        } else if (value.length < 10) {
          errors[fieldName] = 'Location must be at least 10 characters';
        }
        break;
        
      case 'technical_specifications':
        if (!value) {
          errors[fieldName] = 'Technical specifications are required';
        } else if (value.length < 30) {
          errors[fieldName] = 'Technical specifications must be at least 30 characters';
        }
        break;
        
      case 'environmental_impact':
        if (!value) {
          errors[fieldName] = 'Environmental impact assessment is required';
        }
        break;
        
      case 'legal_clearances':
        if (!value) {
          errors[fieldName] = 'Legal clearances are required';
        }
        break;
    }
    
    setRealTimeValidation(prev => ({
      ...prev,
      [fieldName]: errors[fieldName] || null
    }));
  };

  const calculateEstimatedSubsidy = () => {
    try {
      const capacity = parseFloat(formData.plant_capacity) || 0;
      const cost = parseFloat(formData.project_cost) || 0;
      const technology = formData.technology_type;
      const location = formData.location.toLowerCase();
      
      if (capacity > 0 && cost > 0) {
        // Base subsidy: ₹50,000 per MW
        let baseSubsidy = capacity * 50000;
        
        // Technology bonus
        let techBonus = 0;
        if (technology === 'pem_electrolysis') techBonus = 0.15;
        else if (technology === 'solid_oxide_electrolysis') techBonus = 0.20;
        
        // Location bonus
        let locationBonus = 0;
        if (location.includes('rural') || location.includes('village')) locationBonus = 0.10;
        else if (location.includes('industrial')) locationBonus = 0.05;
        
        // Calculate total subsidy
        const totalSubsidy = baseSubsidy * (1 + techBonus + locationBonus);
        
        // Cap at ₹50 crore
        const finalSubsidy = Math.min(totalSubsidy, 500000000);
        
        setEstimatedSubsidy(finalSubsidy);
      }
    } catch (error) {
      console.error('Error calculating subsidy:', error);
    }
  };

  const validateForm = () => {
    const errors = {};
    
    // Validate all fields
    Object.keys(formData).forEach(field => {
      validateField(field, formData[field]);
      if (realTimeValidation[field]) {
        errors[field] = realTimeValidation[field];
      }
    });
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the validation errors before submitting');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const response = await hydrogenPlantAPI.apply(formData);
      
      if (response.status === 'approved') {
        toast.success('🎉 Congratulations! Your Hydrogen Plant subsidy has been APPROVED automatically!');
        toast.success(`Subsidy Amount: ₹${response.subsidy_amount.toLocaleString('en-IN')}`);
        toast.success(`Validation Score: ${response.validation_score}%`);
        
        // Show calculation details
        if (response.calculation_details) {
          const details = response.calculation_details;
          toast.success(`Base Amount: ₹${details.base_amount?.toLocaleString('en-IN')}`);
          if (details.technology_bonus > 0) {
            toast.success(`Technology Bonus: +${details.technology_bonus}%`);
          }
          if (details.location_bonus > 0) {
            toast.success(`Location Bonus: +${details.location_bonus}%`);
          }
        }
        
        setTimeout(() => {
          navigate('/dashboard');
        }, 3000);
      } else if (response.status === 'pending_review') {
        toast.success('⏳ Your application is under review. Additional verification may be required.');
        setTimeout(() => {
          navigate('/dashboard');
        }, 2000);
      } else {
        toast.error('❌ Your application was rejected during automated validation.');
        if (response.validation_errors) {
          response.validation_errors.forEach(error => {
            toast.error(error);
          });
        }
      }
      
    } catch (error) {
      console.error('Error submitting application:', error);
      
      if (error.response?.data?.validation_errors) {
        error.response.data.validation_errors.forEach(errorMsg => {
          toast.error(errorMsg);
        });
      } else {
        toast.error('Failed to submit application. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFieldStatus = (fieldName) => {
    if (realTimeValidation[fieldName]) {
      return 'error';
    } else if (formData[fieldName]) {
      return 'success';
    }
    return 'default';
  };

  const getStatusIcon = (fieldName) => {
    const status = getFieldStatus(fieldName);
    
    switch (status) {
      case 'success':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Factory className="w-12 h-12 text-blue-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-800">Hydrogen Plant Subsidy</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Apply for automated Hydrogen Plant subsidy with instant validation and approval. 
            Our AI-powered system will verify your application in real-time.
          </p>
        </div>

        {/* Eligibility Requirements */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4 flex items-center">
            <Shield className="w-6 h-6 text-green-600 mr-2" />
            Eligibility Requirements
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                Minimum plant capacity: 1 MW
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                Valid KYC verification required
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                Future installation date
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                Realistic project cost
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                Detailed technical specifications
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                Environmental compliance
              </div>
            </div>
          </div>
        </div>

        {/* Estimated Subsidy Calculator */}
        {estimatedSubsidy > 0 && (
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg shadow-lg p-6 mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
              <Calculator className="w-6 h-6 text-green-600 mr-2" />
              Estimated Subsidy Amount
            </h3>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-600 mb-2">
                ₹{estimatedSubsidy.toLocaleString('en-IN')}
              </div>
              <p className="text-gray-600">
                Based on your current inputs. Final amount will be calculated during validation.
              </p>
            </div>
          </div>
        )}

        {/* Application Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Application Form</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Plant Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Plant Capacity (MW) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="plant_capacity"
                  value={formData.plant_capacity}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('plant_capacity') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('plant_capacity') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="Enter plant capacity (1-1000 MW)"
                  step="0.1"
                  min="1"
                  max="1000"
                />
                {getStatusIcon('plant_capacity') && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {getStatusIcon('plant_capacity')}
                  </div>
                )}
              </div>
              {realTimeValidation.plant_capacity && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.plant_capacity}
                </p>
              )}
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
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  getFieldStatus('technology_type') === 'error' 
                    ? 'border-red-500' 
                    : getFieldStatus('technology_type') === 'success'
                    ? 'border-green-500'
                    : 'border-gray-300'
                }`}
              >
                <option value="">Select technology type</option>
                {systemTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
              {realTimeValidation.technology_type && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.technology_type}
                </p>
              )}
            </div>

            {/* Project Cost */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project Cost (₹) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  name="project_cost"
                  value={formData.project_cost}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('project_cost') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('project_cost') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="Enter total project cost"
                  min="1000000"
                />
                {getStatusIcon('project_cost') && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {getStatusIcon('project_cost')}
                  </div>
                )}
              </div>
              {realTimeValidation.project_cost && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.project_cost}
                </p>
              )}
            </div>

            {/* Installation Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Installation Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  name="installation_date"
                  value={formData.installation_date}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('installation_date') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('installation_date') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                />
                {getStatusIcon('installation_date') && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {getStatusIcon('installation_date')}
                  </div>
                )}
              </div>
              {realTimeValidation.installation_date && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.installation_date}
                </p>
              )}
            </div>

            {/* Purpose */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Purpose <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <textarea
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleInputChange}
                  rows="3"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('purpose') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('purpose') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="Describe the purpose of your hydrogen plant (minimum 20 characters)"
                />
                {getStatusIcon('purpose') && (
                  <div className="absolute right-3 top-3">
                    {getStatusIcon('purpose')}
                  </div>
                )}
              </div>
              {realTimeValidation.purpose && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.purpose}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                {formData.purpose.length}/20 characters minimum
              </p>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('location') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('location') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="Enter detailed location (minimum 10 characters)"
                />
                {getStatusIcon('location') && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    {getStatusIcon('location')}
                  </div>
                )}
              </div>
              {realTimeValidation.location && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.location}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                {formData.location.length}/10 characters minimum
              </p>
            </div>

            {/* Technical Specifications */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Technical Specifications <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <textarea
                  name="technical_specifications"
                  value={formData.technical_specifications}
                  onChange={handleInputChange}
                  rows="4"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('technical_specifications') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('technical_specifications') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="Provide detailed technical specifications (minimum 30 characters)"
                />
                {getStatusIcon('technical_specifications') && (
                  <div className="absolute right-3 top-3">
                    {getStatusIcon('technical_specifications')}
                  </div>
                )}
              </div>
              {realTimeValidation.technical_specifications && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.technical_specifications}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                {formData.technical_specifications.length}/30 characters minimum
              </p>
            </div>

            {/* Environmental Impact */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Environmental Impact Assessment <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <textarea
                  name="environmental_impact"
                  value={formData.environmental_impact}
                  onChange={handleInputChange}
                  rows="3"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('environmental_impact') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('environmental_impact') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="Describe environmental impact and mitigation measures"
                />
                {getStatusIcon('environmental_impact') && (
                  <div className="absolute right-3 top-3">
                    {getStatusIcon('environmental_impact')}
                  </div>
                )}
              </div>
              {realTimeValidation.environmental_impact && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.environmental_impact}
                </p>
              )}
            </div>

            {/* Legal Clearances */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Legal Clearances <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <textarea
                  name="legal_clearances"
                  value={formData.legal_clearances}
                  onChange={handleInputChange}
                  rows="3"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                    getFieldStatus('legal_clearances') === 'error' 
                      ? 'border-red-500' 
                      : getFieldStatus('legal_clearances') === 'success'
                      ? 'border-green-500'
                      : 'border-gray-300'
                  }`}
                  placeholder="List all required legal clearances and permits"
                />
                {getStatusIcon('legal_clearances') && (
                  <div className="absolute right-3 top-3">
                    {getStatusIcon('legal_clearances')}
                  </div>
                )}
              </div>
              {realTimeValidation.legal_clearances && (
                <p className="mt-1 text-sm text-red-600 flex items-center">
                  <AlertCircle className="w-4 h-4 mr-1" />
                  {realTimeValidation.legal_clearances}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-6">
              <button
                type="submit"
                disabled={isSubmitting || Object.keys(realTimeValidation).some(key => realTimeValidation[key])}
                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-all duration-200 ${
                  isSubmitting || Object.keys(realTimeValidation).some(key => realTimeValidation[key])
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-1'
                }`}
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-2"></div>
                    Processing Application...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <Zap className="w-6 h-6 mr-2" />
                    Submit Application for Automated Validation
                  </div>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Information Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-8">
          <h3 className="text-lg font-semibold text-blue-800 mb-3 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2" />
            How Automated Validation Works
          </h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-blue-700">
            <div>
              <p className="mb-2"><strong>1. Form Validation:</strong> All fields are validated in real-time</p>
              <p className="mb-2"><strong>2. Data Verification:</strong> AI checks for realistic values and patterns</p>
              <p className="mb-2"><strong>3. Fraud Detection:</strong> Advanced algorithms detect suspicious applications</p>
            </div>
            <div>
              <p className="mb-2"><strong>4. Eligibility Check:</strong> Automatic verification of all criteria</p>
              <p className="mb-2"><strong>5. Subsidy Calculation:</strong> Real-time amount calculation with bonuses</p>
              <p className="mb-2"><strong>6. Instant Decision:</strong> Approval/rejection within seconds</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HydrogenPlantSubsidyForm;
