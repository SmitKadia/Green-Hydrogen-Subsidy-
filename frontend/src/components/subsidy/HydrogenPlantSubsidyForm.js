import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { hydrogenPlantAPI, paymentAPI, certificateAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { Factory, Calendar, CreditCard, IndianRupee } from 'lucide-react';

const HydrogenPlantSubsidyForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);
  const [feeDetails, setFeeDetails] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [formData, setFormData] = useState({
    plant_capacity: '',
    technology_type: '',
    project_cost: '',
    installation_date: '',
    purpose: '',
    location: '',
    // Certificate verification fields
    cert_id: '',
    cert_type: '',
    issued_to_name: '',
    issued_to_id: '',
    plant_location: ''
  });

  const systemTypes = [
    { value: 'alkaline_electrolysis', label: 'Alkaline Electrolysis', bonus: '0%' },
    { value: 'pem_electrolysis', label: 'PEM Electrolysis', bonus: '15%' },
    { value: 'solid_oxide_electrolysis', label: 'Solid Oxide Electrolysis', bonus: '20%' }
  ];

  const capacityRanges = [
    { value: '1-10', label: '1-10 MW', bonus: '0%' },
    { value: '11-50', label: '11-50 MW', bonus: '5%' },
    { value: '51-100', label: '51-100 MW', bonus: '10%' },
    { value: '101-500', label: '101-500 MW', bonus: '15%' },
    { value: '500+', label: '500+ MW', bonus: '20%' }
  ];

  const costRanges = [
    { value: '1000000-5000000', label: '₹10L - ₹50L', bonus: '0%' },
    { value: '5000001-20000000', label: '₹50L - ₹2Cr', bonus: '5%' },
    { value: '20000001-50000000', label: '₹2Cr - ₹5Cr', bonus: '10%' },
    { value: '50000001+', label: '₹5Cr+', bonus: '15%' }
  ];

  const purposeOptions = [
    { value: 'industrial_production', label: 'Industrial Hydrogen Production' },
    { value: 'energy_storage', label: 'Energy Storage' },
    { value: 'transportation', label: 'Transportation Fuel' },
    { value: 'power_generation', label: 'Power Generation' },
    { value: 'research_development', label: 'Research & Development' }
  ];

  const locationTypes = [
    { value: 'urban', label: 'Urban Area', bonus: '0%' },
    { value: 'rural', label: 'Rural Area', bonus: '10%' },
    { value: 'industrial', label: 'Industrial Zone', bonus: '5%' }
  ];

  const certificateTypes = [
    { value: 'Pollution NOC', label: 'Pollution NOC' },
    { value: 'Factory License', label: 'Factory License' },
    { value: 'MSME Certificate', label: 'MSME Certificate' },
    { value: 'GST Registration', label: 'GST Registration' },
    { value: 'Energy Clearance', label: 'Energy Clearance' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const calculateFee = async () => {
    if (!formData.plant_capacity || !formData.technology_type || !formData.project_cost || 
        !formData.installation_date || !formData.purpose || !formData.location) {
      toast.error('Please fill in all required fields first');
      return;
    }

    // Check if certificate fields are filled
    if (!formData.cert_id || !formData.cert_type || !formData.issued_to_name || 
        !formData.issued_to_id || !formData.plant_location) {
      toast.error('Please fill in all certificate verification fields');
      return;
    }

    setIsCalculatingFee(true);
    try {
      // First verify the certificate
      const certVerification = await certificateAPI.verify({
        cert_id: formData.cert_id,
        cert_type: formData.cert_type,
        issued_to_id: formData.issued_to_id,
        issued_to_name: formData.issued_to_name,
        plant_location: formData.plant_location
      });

      if (!certVerification.success) {
        toast.error('Certificate verification failed');
        return;
      }

      const verificationResult = certVerification.verification_result;
      
      if (!verificationResult.verified) {
        toast.error(`Certificate verification failed: ${verificationResult.reason}`);
        return;
      }

      // Certificate verified successfully, now calculate fee
      const response = await paymentAPI.calculateFee('hydrogen_plant', formData);
      if (response.success) {
        setFeeDetails(response.fee_details);
        setShowPaymentModal(true);
        toast.success('Certificate verified successfully! Proceeding with fee calculation.');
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
      const orderResponse = await paymentAPI.createOrder('hydrogen_plant', formData);
      if (!orderResponse.success) {
        toast.error(orderResponse.error || 'Failed to create payment order');
        return;
      }

      const options = {
        key: 'rzp_test_YourTestKeyId', // Replace with your actual Razorpay key
        amount: orderResponse.amount,
        currency: orderResponse.currency,
        name: 'Subsidy Application Fee',
        description: 'Hydrogen Plant Subsidy Application Processing Fee',
        order_id: orderResponse.order_id,
        handler: async function (response) {
          try {
            // Verify payment
            const verifyResponse = await paymentAPI.verifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              subsidy_type: 'hydrogen_plant',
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
            <Factory className="w-12 h-12 text-blue-600 mr-3" />
            <h1 className="text-4xl font-bold text-gray-800">Hydrogen Plant Subsidy</h1>
          </div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Apply for Hydrogen Plant subsidy with simple dropdown selections. 
            No complex validations - just select and submit!
          </p>
        </div>

        {/* Application Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Application Form</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Plant Capacity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Plant Capacity (MW) <span className="text-red-500">*</span>
              </label>
              <select
                  name="plant_capacity"
                  value={formData.plant_capacity}
                  onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select capacity range</option>
                {capacityRanges.map(range => (
                  <option key={range.value} value={range.value}>
                    {range.label} (Bonus: {range.bonus})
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
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select technology type</option>
                {systemTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Project Cost */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project Cost (₹) <span className="text-red-500">*</span>
              </label>
              <select
                  name="project_cost"
                  value={formData.project_cost}
                  onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select cost range</option>
                {costRanges.map(range => (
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
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Purpose */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Purpose <span className="text-red-500">*</span>
              </label>
              <select
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select purpose</option>
                {purposeOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Location <span className="text-red-500">*</span>
              </label>
              <select
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Select location type</option>
                {locationTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label} (Bonus: {type.bonus})
                  </option>
                ))}
              </select>
            </div>

            {/* Certificate Verification Section */}
            <div className="border-t pt-6 mt-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Certificate Verification</h3>
              <p className="text-sm text-gray-600 mb-4">Please provide government-issued certificates for verification</p>
              
              {/* Certificate Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Certificate Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="cert_type"
                  value={formData.cert_type}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select certificate type</option>
                  {certificateTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Certificate ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Certificate Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="cert_id"
                  value={formData.cert_id}
                  onChange={handleInputChange}
                  placeholder="Enter certificate number"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
            </div>

              {/* Issued To Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                  Name on Certificate <span className="text-red-500">*</span>
              </label>
                <input
                  type="text"
                  name="issued_to_name"
                  value={formData.issued_to_name}
                  onChange={handleInputChange}
                  placeholder="Enter name as shown on certificate"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
            </div>

              {/* Issued To ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                  Government ID <span className="text-red-500">*</span>
              </label>
                <input
                  type="text"
                  name="issued_to_id"
                  value={formData.issued_to_id}
                  onChange={handleInputChange}
                  placeholder="PAN, CIN, GSTIN, Aadhaar, etc."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
            </div>

              {/* Plant Location */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                  Plant Address <span className="text-red-500">*</span>
              </label>
                <textarea
                  name="plant_location"
                  value={formData.plant_location}
                  onChange={handleInputChange}
                  placeholder="Enter complete plant address as shown on certificate"
                  rows="3"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-6">
              <button
                type="submit"
                disabled={isCalculatingFee}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isCalculatingFee ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Calculating Fee...
                  </>
                ) : (
                  <>
                    <CreditCard className="h-5 w-5" />
                    Calculate Fee & Proceed
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && feeDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="text-center mb-6">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
                <IndianRupee className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900">Application Fee</h3>
              <p className="text-sm text-gray-500">Please pay the processing fee to submit your application</p>
        </div>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">Base Fee:</span>
                <span className="font-medium">₹{feeDetails.base_fee}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Processing Fee:</span>
                <span className="font-medium">₹{feeDetails.percentage_fee.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2">
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total Amount:</span>
                  <span className="text-blue-600">₹{feeDetails.total_fee.toFixed(2)}</span>
                </div>
              </div>
              {feeDetails.subsidy_amount > 0 && (
                <div className="text-sm text-gray-500 text-center">
                  Estimated subsidy: ₹{feeDetails.subsidy_amount.toLocaleString()}
                </div>
              )}
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Cancel
              </button>
              <button
                onClick={handlePayment}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Pay Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HydrogenPlantSubsidyForm;
