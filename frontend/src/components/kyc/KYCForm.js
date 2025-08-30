import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { kycAPI } from '../../services/api';
import { 
  Shield, 
  Upload, 
  FileText, 
  CreditCard, 
  MapPin, 
  CheckCircle,
  AlertCircle,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

function KYCForm() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    bank_account: '',
    ifsc_code: '',
    address: ''
  });
  const [files, setFiles] = useState({
    aadhaar_doc: null,
    pan_doc: null,
    bank_passbook: null
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    // Redirect if KYC already verified
    if (user?.kyc_status === 'verified') {
      toast.success('Your KYC is already verified!');
      navigate('/dashboard');
    }
  }, [user, navigate]);

  const validateForm = () => {
    const newErrors = {};

    // Bank account validation
    if (!formData.bank_account.trim()) {
      newErrors.bank_account = 'Bank account number is required';
    } else if (!/^\d{9,18}$/.test(formData.bank_account.trim())) {
      newErrors.bank_account = 'Please enter a valid bank account number';
    }

    // IFSC code validation
    if (!formData.ifsc_code.trim()) {
      newErrors.ifsc_code = 'IFSC code is required';
    } else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(formData.ifsc_code.trim().toUpperCase())) {
      newErrors.ifsc_code = 'Please enter a valid IFSC code';
    }

    // Address validation
    if (!formData.address.trim()) {
      newErrors.address = 'Address is required';
    } else if (formData.address.trim().length < 10) {
      newErrors.address = 'Address must be at least 10 characters long';
    }

    // File validation
    if (!files.aadhaar_doc) {
      newErrors.aadhaar_doc = 'Aadhaar document is required';
    }
    if (!files.pan_doc) {
      newErrors.pan_doc = 'PAN document is required';
    }
    if (!files.bank_passbook) {
      newErrors.bank_passbook = 'Bank passbook is required';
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
    
    // Clear validation error when user modifies form
    if (validationError) {
      setValidationError('');
    }
  };

  const handleFileChange = (e, fieldName) => {
    const file = e.target.files[0];
    if (file) {
      // Clear validation error when user uploads new documents
      setValidationError('');
      
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setErrors({
          ...errors,
          [fieldName]: 'Please upload a valid file (JPEG, PNG, or PDF)'
        });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors({
          ...errors,
          [fieldName]: 'File size must be less than 5MB'
        });
        return;
      }

      setFiles({
        ...files,
        [fieldName]: file
      });

      // Clear error
      if (errors[fieldName]) {
        setErrors({
          ...errors,
          [fieldName]: ''
        });
      }
    }
  };

  const removeFile = (fieldName) => {
    setFiles({
      ...files,
      [fieldName]: null
    });
    // Reset file input
    const fileInput = document.getElementById(fieldName);
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      
      // Add form fields
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });

      // Add files
      Object.keys(files).forEach(key => {
        if (files[key]) {
          formDataToSend.append(key, files[key]);
        }
      });

      const response = await kycAPI.submit(formDataToSend);
      
                    // Check if KYC was automatically verified
       if (response.data.status === 'verified') {
         toast.success('🎉 KYC submitted and automatically verified!');
         // Update user context with verified status
         updateUser({ ...user, kyc_status: 'verified' });
         navigate('/dashboard');
       } else {
         // Check if it's a document validation error
         if (response.data.verification_message === 'Please upload valid Documents') {
           toast.error('❌ Please upload valid Documents');
           setValidationError('Please upload valid Documents. Make sure all documents are clear, legible, and authentic.');
         } else {
           toast.success('KYC submitted successfully! We will review your documents.');
           navigate('/dashboard');
         }
       }
    } catch (error) {
      console.error('Error submitting KYC:', error);
      toast.error(error.response?.data?.error || 'Failed to submit KYC');
    } finally {
      setLoading(false);
    }
  };

  const FileUploadField = ({ fieldName, label, description, required = true }) => (
    <div className="form-group">
      <label htmlFor={fieldName} className="form-label">
        {label} {required && <span className="text-danger-500">*</span>}
      </label>
      <div className="mt-1">
        {!files[fieldName] ? (
          <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-primary-400 transition-colors duration-200">
            <div className="space-y-1 text-center">
              <Upload className="mx-auto h-12 w-12 text-gray-400" />
              <div className="flex text-sm text-gray-600">
                <label
                  htmlFor={fieldName}
                  className="relative cursor-pointer bg-white rounded-md font-medium text-primary-600 hover:text-primary-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-primary-500"
                >
                  <span>Upload a file</span>
                  <input
                    id={fieldName}
                    name={fieldName}
                    type="file"
                    className="sr-only"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => handleFileChange(e, fieldName)}
                  />
                </label>
                <p className="pl-1">or drag and drop</p>
              </div>
              <p className="text-xs text-gray-500">PDF, PNG, JPG up to 5MB</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
            <div className="flex items-center">
              <FileText className="h-5 w-5 text-gray-400 mr-2" />
              <span className="text-sm text-gray-700">{files[fieldName].name}</span>
            </div>
            <button
              type="button"
              onClick={() => removeFile(fieldName)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      {errors[fieldName] && <p className="form-error">{errors[fieldName]}</p>}
      {description && <p className="text-sm text-gray-500 mt-1">{description}</p>}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
             {/* Header */}
       <div className="text-center mb-8">
         <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-primary-100 mb-4">
           <Shield className="h-8 w-8 text-primary-600" />
         </div>
         <h1 className="text-3xl font-bold text-gray-900">Complete Your KYC</h1>
         <p className="mt-2 text-gray-600">
           Verify your identity to access subsidy applications
         </p>
         <div className="mt-4">
           <a 
             href="/document-guide" 
             className="inline-flex items-center px-4 py-2 border border-primary-300 text-sm font-medium rounded-md text-primary-700 bg-primary-50 hover:bg-primary-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
           >
             <FileText className="w-4 h-4 mr-2" />
             View Document Upload Guide
           </a>
         </div>
       </div>

             {/* KYC Status Alert */}
       {user?.kyc_status === 'pending' && (
         <div className="card border-l-4 border-warning-400 bg-warning-50 mb-8">
           <div className="flex">
             <div className="flex-shrink-0">
               <AlertCircle className="h-5 w-5 text-warning-400" />
             </div>
             <div className="ml-3">
               <h3 className="text-sm font-medium text-warning-800">
                 KYC Verification in Progress
               </h3>
               <div className="mt-2 text-sm text-warning-700">
                 <p>
                   Your KYC documents are currently under review. You will be notified once the verification is complete.
                 </p>
               </div>
             </div>
           </div>
         </div>
       )}

       {/* Document Validation Error Alert */}
       {validationError && (
         <div className="card border-l-4 border-red-400 bg-red-50 mb-8">
           <div className="flex">
             <div className="flex-shrink-0">
               <AlertCircle className="h-5 w-5 text-red-400" />
             </div>
             <div className="ml-3">
               <h3 className="text-sm font-medium text-red-800">
                 Document Validation Failed
               </h3>
               <div className="mt-2 text-sm text-red-700">
                 <p>{validationError}</p>
                 <p className="mt-2">
                   <strong>Please ensure:</strong>
                 </p>
                 <ul className="list-disc list-inside mt-1 space-y-1">
                   <li>All documents are clear and legible</li>
                   <li>Documents are authentic and not tampered with</li>
                   <li>File formats are supported (PDF, JPEG, PNG)</li>
                   <li>File sizes are under 5MB</li>
                 </ul>
               </div>
             </div>
           </div>
         </div>
       )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Bank Details Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <CreditCard className="h-5 w-5 text-primary-600 mr-2" />
            Bank Account Details
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="form-group">
              <label htmlFor="bank_account" className="form-label">
                Bank Account Number <span className="text-danger-500">*</span>
              </label>
              <input
                id="bank_account"
                name="bank_account"
                type="text"
                required
                className={`input-field ${errors.bank_account ? 'border-danger-500' : ''}`}
                placeholder="Enter your bank account number"
                value={formData.bank_account}
                onChange={handleInputChange}
              />
              {errors.bank_account && <p className="form-error">{errors.bank_account}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="ifsc_code" className="form-label">
                IFSC Code <span className="text-danger-500">*</span>
              </label>
              <input
                id="ifsc_code"
                name="ifsc_code"
                type="text"
                required
                className={`input-field ${errors.ifsc_code ? 'border-danger-500' : ''}`}
                placeholder="Enter IFSC code"
                value={formData.ifsc_code}
                onChange={handleInputChange}
              />
              {errors.ifsc_code && <p className="form-error">{errors.ifsc_code}</p>}
            </div>
          </div>
        </div>

        {/* Address Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <MapPin className="h-5 w-5 text-primary-600 mr-2" />
            Address Information
          </h2>
          
          <div className="form-group">
            <label htmlFor="address" className="form-label">
              Complete Address <span className="text-danger-500">*</span>
            </label>
            <textarea
              id="address"
              name="address"
              rows="4"
              required
              className={`input-field ${errors.address ? 'border-danger-500' : ''}`}
              placeholder="Enter your complete residential address"
              value={formData.address}
              onChange={handleInputChange}
            />
            {errors.address && <p className="form-error">{errors.address}</p>}
          </div>
        </div>

        {/* Document Upload Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
            <FileText className="h-5 w-5 text-primary-600 mr-2" />
            Document Upload
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FileUploadField
              fieldName="aadhaar_doc"
              label="Aadhaar Card"
              description="Upload a clear copy of your Aadhaar card"
            />
            
            <FileUploadField
              fieldName="pan_doc"
              label="PAN Card"
              description="Upload a clear copy of your PAN card"
            />
            
            <FileUploadField
              fieldName="bank_passbook"
              label="Bank Passbook"
              description="Upload first page of your bank passbook"
            />
            
            
          </div>
        </div>

        {/* Important Notes */}
        <div className="card border-l-4 border-blue-400 bg-blue-50">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-blue-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Important Information</h3>
              <div className="mt-2 text-sm text-blue-700">
                                 <ul className="list-disc list-inside space-y-1">
                   <li>All documents must be clear and legible</li>
                   <li>File size should not exceed 5MB per document</li>
                   <li>Accepted formats: PDF, JPEG, PNG</li>
                   <li>Documents will be automatically verified using AI and database checks</li>
                   <li>Address proof is not required as it's verified from other documents</li>
                   <li>KYC verification happens instantly with document validation</li>
                 </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-center">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary px-8 py-3 text-lg"
          >
            {loading ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Submitting...
              </div>
            ) : (
              <div className="flex items-center">
                <Shield className="h-5 w-5 mr-2" />
                Submit KYC Application
              </div>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default KYCForm;
