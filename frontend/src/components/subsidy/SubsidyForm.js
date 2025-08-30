import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { subsidyAPI } from '../../services/api';
import { 
  FileText, 
  DollarSign, 
  Target, 
  AlertCircle,
  CheckCircle,
  Clock,
  XCircle,
  TrendingUp,
  BarChart3
} from 'lucide-react';
import toast from 'react-hot-toast';

function SubsidyForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    scheme_type: '',
    amount: '',
    purpose: '',
    additional_details: '',
    // Additional fields for specific subsidy types
    plant_capacity: '',
    technology_type: '',
    project_cost: '',
    installation_date: '',
    location: '',
    technical_specifications: '',
    environmental_impact: '',
    legal_clearances: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [userSubsidyStats, setUserSubsidyStats] = useState({
    totalSubsidies: 0,
    totalAmount: 0,
    approvedSubsidies: 0,
    pendingSubsidies: 0
  });

  // Available subsidy schemes - Updated to match backend validation
  const subsidySchemes = [
    {
      id: 'hydrogen_plant',
      name: 'Hydrogen Plant Subsidy',
      description: 'Government subsidy for hydrogen production plants with green energy bonuses',
      maxAmount: 10000000,
      requirements: ['Valid KYC', 'Plant capacity 1-1000 MW', 'Environmental clearances', 'Technical specifications']
    },
    {
      id: 'solar_energy',
      name: 'Solar Energy Subsidy',
      description: 'Comprehensive subsidy for solar power projects and installations',
      maxAmount: 500000,
      requirements: ['Valid KYC', 'Minimum 1 kW capacity', 'Technical specifications', 'Legal clearances']
    },
    {
      id: 'ev_charging',
      name: 'EV Charging Infrastructure',
      description: 'Subsidy for electric vehicle charging stations',
      maxAmount: 300000,
      requirements: ['Valid KYC', 'Minimum 3 kW power rating', 'Location specifications', 'Safety certifications']
    },
    {
      id: 'waste_to_energy',
      name: 'Waste to Energy',
      description: 'Subsidy for waste processing plants converting waste to clean energy',
      maxAmount: 800000,
      requirements: ['Valid KYC', 'Minimum 5 tons/day capacity', 'Environmental impact assessment', 'Legal clearances']
    }
  ];

  useEffect(() => {
    // Check if user can apply for subsidy
    if (user?.kyc_status !== 'verified') {
      toast.error('You must complete KYC verification before applying for subsidies');
      navigate('/kyc');
    } else {
      // Fetch user's subsidy statistics
      fetchUserSubsidyStats();
    }
  }, [user, navigate]);

  const fetchUserSubsidyStats = async () => {
    try {
      console.log('Fetching user subsidy stats...');
      const stats = await subsidyAPI.getStats();
      console.log('Received stats:', stats);
      setUserSubsidyStats({
        totalSubsidies: stats.total_applications || 0,
        totalAmount: stats.total_subsidy_amount || 0,
        approvedSubsidies: stats.approved_subsidies || 0,
        pendingSubsidies: stats.pending_subsidies || 0
      });
      console.log('Updated userSubsidyStats:', {
        totalSubsidies: stats.total_applications || 0,
        totalAmount: stats.total_subsidy_amount || 0,
        approvedSubsidies: stats.approved_subsidies || 0,
        pendingSubsidies: stats.pending_subsidies || 0
      });
    } catch (error) {
      console.error('Error fetching subsidy stats:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Scheme type validation
    if (!formData.scheme_type) {
      newErrors.scheme_type = 'Please select a subsidy scheme';
    }

    // Amount validation
    if (!formData.amount) {
      newErrors.amount = 'Amount is required';
    } else {
      const amount = parseFloat(formData.amount);
      if (isNaN(amount) || amount <= 0) {
        newErrors.amount = 'Please enter a valid amount';
      } else {
        const selectedScheme = subsidySchemes.find(s => s.id === formData.scheme_type);
        if (selectedScheme && amount > selectedScheme.maxAmount) {
          newErrors.amount = `Maximum amount for this scheme is ₹${selectedScheme.maxAmount.toLocaleString()}`;
        }
      }
    }

    // Purpose validation
    if (!formData.purpose.trim()) {
      newErrors.purpose = 'Purpose is required';
    } else if (formData.purpose.trim().length < 10) {
      newErrors.purpose = 'Purpose must be at least 10 characters long';
    }

    // Type-specific validations
    if (formData.scheme_type) {
      if (!formData.plant_capacity) {
        newErrors.plant_capacity = `${formData.scheme_type === 'hydrogen_plant' ? 'Plant capacity' : 
                                   formData.scheme_type === 'solar_energy' ? 'Capacity' :
                                   formData.scheme_type === 'ev_charging' ? 'Power rating' :
                                   'Processing capacity'} is required`;
      }
      
      if (!formData.technology_type) {
        newErrors.technology_type = `${formData.scheme_type === 'hydrogen_plant' ? 'Technology type' : 
                                   formData.scheme_type === 'solar_energy' ? 'System type' :
                                   formData.scheme_type === 'ev_charging' ? 'Charger type' :
                                   'Technology type'} is required`;
      }
      
      if (!formData.project_cost) {
        newErrors.project_cost = 'Project cost is required';
      }
      
      if (!formData.installation_date) {
        newErrors.installation_date = 'Installation date is required';
      }
      
      if (!formData.location.trim()) {
        newErrors.location = 'Location is required';
      }
      
      if (!formData.technical_specifications.trim()) {
        newErrors.technical_specifications = 'Technical specifications are required';
      }
      
      if (!formData.environmental_impact.trim()) {
        newErrors.environmental_impact = 'Environmental impact assessment is required';
      }
      
      if (!formData.legal_clearances.trim()) {
        newErrors.legal_clearances = 'Legal clearances are required';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Prepare form data based on subsidy type
      const formDataForBackend = {
        amount: parseFloat(formData.amount),
        purpose: formData.purpose.trim(),
        additional_details: formData.additional_details.trim() || undefined,
        location: formData.location.trim(),
        technical_specifications: formData.technical_specifications.trim(),
        environmental_impact: formData.environmental_impact.trim(),
        legal_clearances: formData.legal_clearances.trim()
      };

      // Add type-specific fields
      if (formData.scheme_type === 'hydrogen_plant') {
        formDataForBackend.plant_capacity = parseFloat(formData.plant_capacity);
        formDataForBackend.technology_type = formData.technology_type;
        formDataForBackend.project_cost = parseFloat(formData.project_cost);
        formDataForBackend.installation_date = formData.installation_date;
      } else if (formData.scheme_type === 'solar_energy') {
        formDataForBackend.capacity = parseFloat(formData.plant_capacity);
        formDataForBackend.system_type = formData.technology_type;
        formDataForBackend.cost = parseFloat(formData.project_cost);
        formDataForBackend.installation_date = formData.installation_date;
      } else if (formData.scheme_type === 'ev_charging') {
        formDataForBackend.power_rating = parseFloat(formData.plant_capacity);
        formDataForBackend.charger_type = formData.technology_type;
        formDataForBackend.cost = parseFloat(formData.project_cost);
        formDataForBackend.installation_date = formData.installation_date;
      } else if (formData.scheme_type === 'waste_to_energy') {
        formDataForBackend.processing_capacity = parseFloat(formData.plant_capacity);
        formDataForBackend.technology_type = formData.technology_type;
        formDataForBackend.cost = parseFloat(formData.project_cost);
        formDataForBackend.installation_date = formData.installation_date;
      }

      const response = await subsidyAPI.apply(formData.scheme_type, formDataForBackend, {});
      
              if (response.status === 'approved') {
          toast.success('🎉 Congratulations! Your subsidy application has been APPROVED automatically!');
          toast.success(`Subsidy Amount: ₹${response.subsidy_amount.toLocaleString('en-IN')}`);
          toast.success(`Validation Score: ${response.validation_score}%`);
          // Refresh user stats
          fetchUserSubsidyStats();
          setTimeout(() => navigate('/dashboard'), 3000);
        } else if (response.status === 'pending_review') {
          toast.success('⏳ Your application is under review. Additional verification may be required.');
          // Refresh user stats
          fetchUserSubsidyStats();
          setTimeout(() => navigate('/dashboard'), 2000);
        } else {
          toast.error('❌ Your application was rejected during automated validation.');
          if (response.validation_errors) {
            response.validation_errors.forEach(error => {
              toast.error(error);
            });
          }
        }
    } catch (error) {
      console.error('Error submitting subsidy application:', error);
      if (error.response?.data?.validation_errors) {
        error.response.data.validation_errors.forEach(errorMsg => {
          toast.error(errorMsg);
        });
      } else {
      toast.error(error.response?.data?.error || 'Failed to submit application');
      }
    } finally {
      setLoading(false);
    }
  };

  const getSelectedScheme = () => {
    return subsidySchemes.find(s => s.id === formData.scheme_type);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-warning-500" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-success-500" />;
      case 'rejected':
        return <XCircle className="h-4 w-4 text-danger-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-success-100 mb-4">
          <FileText className="h-8 w-8 text-success-600" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900">Apply for Subsidy</h1>
        <p className="mt-2 text-gray-600">
          Submit your application for government subsidy schemes
        </p>
      </div>

      {/* User Subsidy Statistics Bar */}
      <div className="card bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 mb-8">
        <h3 className="text-lg font-semibold text-blue-800 mb-4 flex items-center">
          <BarChart3 className="h-5 w-5 mr-2" />
          Your Subsidy Summary
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{userSubsidyStats.totalSubsidies}</div>
            <div className="text-sm text-blue-700">Total Applications</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">₹{userSubsidyStats.totalAmount.toLocaleString()}</div>
            <div className="text-sm text-green-700">Total Received</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{userSubsidyStats.approvedSubsidies}</div>
            <div className="text-sm text-blue-700">Approved</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{userSubsidyStats.pendingSubsidies}</div>
            <div className="text-sm text-yellow-700">Pending</div>
          </div>
        </div>
        {userSubsidyStats.totalAmount > 0 && (
          <div className="mt-4 p-3 bg-blue-100 rounded-lg">
            <div className="text-sm text-blue-800">
              <strong>Note:</strong> You have received ₹{userSubsidyStats.totalAmount.toLocaleString()} in total subsidies. 
              Multiple applications are allowed for different subsidy types.
            </div>
          </div>
        )}
        {/* Debug info */}
        <div className="mt-4 p-2 bg-gray-100 rounded text-xs text-gray-600">
          Debug: totalSubsidies={userSubsidyStats.totalSubsidies}, totalAmount={userSubsidyStats.totalAmount}, 
          approvedSubsidies={userSubsidyStats.approvedSubsidies}, pendingSubsidies={userSubsidyStats.pendingSubsidies}
        </div>
      </div>

      {/* KYC Status Check */}
      {user?.kyc_status !== 'verified' && (
        <div className="card border-l-4 border-danger-400 bg-danger-50 mb-8">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-danger-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-danger-800">
                KYC Verification Required
              </h3>
              <div className="mt-2 text-sm text-danger-700">
                <p>
                  You must complete your KYC verification before applying for subsidies. 
                  Please complete your KYC first.
                </p>
              </div>
              <div className="mt-4">
                <button
                  onClick={() => navigate('/kyc')}
                  className="btn-danger text-sm"
                >
                  Complete KYC First
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Scheme Selection */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <Target className="h-5 w-5 text-primary-600 mr-2" />
            Select Subsidy Scheme
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subsidySchemes.map((scheme) => (
              <div
                key={scheme.id}
                className={`border-2 rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                  formData.scheme_type === scheme.id
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setFormData({ ...formData, scheme_type: scheme.id })}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900">{scheme.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{scheme.description}</p>
                    <p className="text-sm font-medium text-primary-600 mt-2">
                      Max Amount: ₹{scheme.maxAmount.toLocaleString()}
                    </p>
                    <div className="mt-2">
                      <p className="text-xs text-gray-500 font-medium">Requirements:</p>
                      <ul className="text-xs text-gray-600 mt-1 space-y-1">
                        {scheme.requirements.map((req, index) => (
                          <li key={index} className="flex items-center">
                            <CheckCircle className="h-3 w-3 text-success-500 mr-1" />
                            {req}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    formData.scheme_type === scheme.id
                      ? 'border-primary-500 bg-primary-500'
                      : 'border-gray-300'
                  }`}>
                    {formData.scheme_type === scheme.id && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {errors.scheme_type && <p className="form-error mt-2">{errors.scheme_type}</p>}
        </div>

        {/* Application Details */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <FileText className="h-5 w-5 text-primary-600 mr-2" />
            Application Details
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-group">
              <label htmlFor="amount" className="form-label">
                Requested Amount <span className="text-danger-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <DollarSign className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="amount"
                  name="amount"
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  className={`input-field pl-10 ${errors.amount ? 'border-danger-500' : ''}`}
                  placeholder="Enter amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                />
              </div>
              {errors.amount && <p className="form-error">{errors.amount}</p>}
              {getSelectedScheme() && (
                <p className="text-sm text-gray-500 mt-1">
                  Maximum eligible amount: ₹{getSelectedScheme().maxAmount.toLocaleString()}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="purpose" className="form-label">
                Purpose <span className="text-danger-500">*</span>
              </label>
              <textarea
                id="purpose"
                name="purpose"
                rows="3"
                required
                className={`input-field ${errors.purpose ? 'border-danger-500' : ''}`}
                placeholder="Describe the purpose of this subsidy"
                value={formData.purpose}
                onChange={handleInputChange}
              />
              {errors.purpose && <p className="form-error">{errors.purpose}</p>}
            </div>
          </div>

          {/* Type-specific fields */}
          {formData.scheme_type && (
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {getSelectedScheme()?.name} - Specific Details
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Capacity/Plant Capacity */}
                <div className="form-group">
                  <label htmlFor="plant_capacity" className="form-label">
                    {formData.scheme_type === 'hydrogen_plant' ? 'Plant Capacity (MW)' : 
                     formData.scheme_type === 'solar_energy' ? 'Capacity (kW)' :
                     formData.scheme_type === 'ev_charging' ? 'Power Rating (kW)' :
                     'Processing Capacity (tons/day)'} <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="plant_capacity"
                    name="plant_capacity"
                    type="number"
                    required
                    min="1"
                    step="0.01"
                    className={`input-field ${errors.plant_capacity ? 'border-danger-500' : ''}`}
                    placeholder={`Enter ${formData.scheme_type === 'hydrogen_plant' ? 'plant capacity' : 
                                formData.scheme_type === 'solar_energy' ? 'capacity' :
                                formData.scheme_type === 'ev_charging' ? 'power rating' :
                                'processing capacity'}`}
                    value={formData.plant_capacity}
                    onChange={handleInputChange}
                  />
                  {errors.plant_capacity && <p className="form-error">{errors.plant_capacity}</p>}
                </div>

                {/* Technology Type */}
                <div className="form-group">
                  <label htmlFor="technology_type" className="form-label">
                    {formData.scheme_type === 'hydrogen_plant' ? 'Technology Type' : 
                     formData.scheme_type === 'solar_energy' ? 'System Type' :
                     formData.scheme_type === 'ev_charging' ? 'Charger Type' :
                     'Technology Type'} <span className="text-danger-500">*</span>
                  </label>
                  <select
                    id="technology_type"
                    name="technology_type"
                    required
                    className={`input-field ${errors.technology_type ? 'border-danger-500' : ''}`}
                    value={formData.technology_type}
                    onChange={handleInputChange}
                  >
                    <option value="">Select {formData.scheme_type === 'hydrogen_plant' ? 'technology type' : 
                                      formData.scheme_type === 'solar_energy' ? 'system type' :
                                      formData.scheme_type === 'ev_charging' ? 'charger type' :
                                      'technology type'}</option>
                    {formData.scheme_type === 'hydrogen_plant' && (
                      <>
                        <option value="alkaline_electrolysis">Alkaline Electrolysis</option>
                        <option value="pem_electrolysis">PEM Electrolysis</option>
                        <option value="solid_oxide_electrolysis">Solid Oxide Electrolysis</option>
                      </>
                    )}
                    {formData.scheme_type === 'solar_energy' && (
                      <>
                        <option value="rooftop">Rooftop</option>
                        <option value="ground_mounted">Ground Mounted</option>
                        <option value="floating">Floating</option>
                        <option value="bipv">BIPV</option>
                      </>
                    )}
                    {formData.scheme_type === 'ev_charging' && (
                      <>
                        <option value="slow">Slow Charger</option>
                        <option value="fast">Fast Charger</option>
                        <option value="ultra_fast">Ultra-Fast Charger</option>
                        <option value="dc_fast">DC Fast Charger</option>
                      </>
                    )}
                    {formData.scheme_type === 'waste_to_energy' && (
                      <>
                        <option value="incineration">Incineration</option>
                        <option value="gasification">Gasification</option>
                        <option value="pyrolysis">Pyrolysis</option>
                        <option value="anaerobic_digestion">Anaerobic Digestion</option>
                      </>
                    )}
                  </select>
                  {errors.technology_type && <p className="form-error">{errors.technology_type}</p>}
                </div>

                {/* Project Cost */}
                <div className="form-group">
                  <label htmlFor="project_cost" className="form-label">
                    Project Cost (₹) <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="project_cost"
                    name="project_cost"
                    type="number"
                    required
                    min="100000"
                    step="1000"
                    className={`input-field ${errors.project_cost ? 'border-danger-500' : ''}`}
                    placeholder="Enter total project cost"
                    value={formData.project_cost}
                    onChange={handleInputChange}
                  />
                  {errors.project_cost && <p className="form-error">{errors.project_cost}</p>}
                </div>

                {/* Installation Date */}
                <div className="form-group">
                  <label htmlFor="installation_date" className="form-label">
                    Installation Date <span className="text-danger-500">*</span>
                  </label>
                  <input
                    id="installation_date"
                    name="installation_date"
                    type="date"
                    required
                    className={`input-field ${errors.installation_date ? 'border-danger-500' : ''}`}
                    value={formData.installation_date}
                    onChange={handleInputChange}
                  />
                  {errors.installation_date && <p className="form-error">{errors.installation_date}</p>}
                </div>
              </div>

              {/* Additional required fields */}
              <div className="grid grid-cols-1 gap-6 mt-6">
                <div className="form-group">
                  <label htmlFor="location" className="form-label">
                    Location <span className="text-danger-500">*</span>
                  </label>
                  <textarea
                    id="location"
                    name="location"
                    rows="2"
                    required
                    className={`input-field ${errors.location ? 'border-danger-500' : ''}`}
                    placeholder="Provide detailed location of the project"
                    value={formData.location}
                    onChange={handleInputChange}
                  />
                  {errors.location && <p className="form-error">{errors.location}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="technical_specifications" className="form-label">
                    Technical Specifications <span className="text-danger-500">*</span>
                  </label>
                  <textarea
                    id="technical_specifications"
                    name="technical_specifications"
                    rows="3"
                    required
                    className={`input-field ${errors.technical_specifications ? 'border-danger-500' : ''}`}
                    placeholder="Provide detailed technical specifications"
                    value={formData.technical_specifications}
                    onChange={handleInputChange}
                  />
                  {errors.technical_specifications && <p className="form-error">{errors.technical_specifications}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="environmental_impact" className="form-label">
                    Environmental Impact Assessment <span className="text-danger-500">*</span>
                  </label>
                  <textarea
                    id="environmental_impact"
                    name="environmental_impact"
                    rows="3"
                    required
                    className={`input-field ${errors.environmental_impact ? 'border-danger-500' : ''}`}
                    placeholder="Describe environmental impact and mitigation measures"
                    value={formData.environmental_impact}
                    onChange={handleInputChange}
                  />
                  {errors.environmental_impact && <p className="form-error">{errors.environmental_impact}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="legal_clearances" className="form-label">
                    Legal Clearances <span className="text-danger-500">*</span>
                  </label>
                  <textarea
                    id="legal_clearances"
                    name="legal_clearances"
                    rows="3"
                    required
                    className={`input-field ${errors.legal_clearances ? 'border-danger-500' : ''}`}
                    placeholder="List all required legal clearances and permits"
                    value={formData.legal_clearances}
                    onChange={handleInputChange}
                  />
                  {errors.legal_clearances && <p className="form-error">{errors.legal_clearances}</p>}
                </div>
              </div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="additional_details" className="form-label">
              Additional Details
            </label>
            <textarea
              id="additional_details"
              name="additional_details"
              rows="4"
              className="input-field"
              placeholder="Provide any additional information that might help in processing your application"
              value={formData.additional_details}
              onChange={handleInputChange}
            />
            <p className="text-sm text-gray-500 mt-1">
              Optional: Include relevant details, supporting information, or special circumstances
            </p>
          </div>
        </div>

        {/* Selected Scheme Summary */}
        {getSelectedScheme() && (
          <div className="card bg-primary-50 border border-primary-200">
            <h3 className="text-lg font-medium text-primary-900 mb-4">
              Scheme Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-primary-700">
                  <span className="font-medium">Scheme:</span> {getSelectedScheme().name}
                </p>
                <p className="text-sm text-primary-700">
                  <span className="font-medium">Max Amount:</span> ₹{getSelectedScheme().maxAmount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-primary-700">
                  <span className="font-medium">Requested Amount:</span> ₹{formData.amount ? parseFloat(formData.amount).toLocaleString() : '0'}
                </p>
                <p className="text-sm text-primary-700">
                  <span className="font-medium">Status:</span> 
                  <span className="ml-1 inline-flex items-center">
                    {getStatusIcon('pending')}
                    <span className="ml-1 status-badge status-pending">Pending</span>
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Important Information */}
        <div className="card border-l-4 border-blue-400 bg-blue-50">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Important Information</h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc list-inside space-y-1">
                  <li>Ensure all information provided is accurate and complete</li>
                  <li>Application processing typically takes 5-7 business days</li>
                  <li>You will be notified via email about the application status</li>
                  <li>Approved applications will be processed for payment within 2-3 business days</li>
                  <li>Keep all supporting documents ready for verification if required</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-center">
          <button
            type="submit"
            disabled={loading || user?.kyc_status !== 'verified'}
            className="btn-success px-8 py-3 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Submitting...
              </div>
            ) : (
              <div className="flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Submit Application
              </div>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default SubsidyForm;
