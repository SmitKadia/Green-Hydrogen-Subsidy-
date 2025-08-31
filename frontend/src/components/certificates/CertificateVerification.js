import React, { useState, useEffect } from 'react';
import { certificateAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { FileText, CheckCircle, XCircle, Search, AlertCircle } from 'lucide-react';

const CertificateVerification = () => {
  const [certificateTypes, setCertificateTypes] = useState([]);
  const [verificationForm, setVerificationForm] = useState({
    cert_id: '',
    cert_type: '',
    issued_to_name: '',
    issued_to_id: '',
    plant_location: ''
  });
  const [verificationResult, setVerificationResult] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    loadCertificateTypes();
  }, []);

  const loadCertificateTypes = async () => {
    try {
      const response = await certificateAPI.getTypes();
      if (response.success) {
        setCertificateTypes(response.certificate_types);
      }
    } catch (error) {
      console.error('Error loading certificate types:', error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setVerificationForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleVerification = async (e) => {
    e.preventDefault();
    
    if (!verificationForm.cert_id || !verificationForm.cert_type || 
        !verificationForm.issued_to_name || !verificationForm.issued_to_id || 
        !verificationForm.plant_location) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsVerifying(true);
    try {
      const response = await certificateAPI.verify(verificationForm);
      if (response.success) {
        setVerificationResult(response.verification_result);
        if (response.verification_result.verified) {
          toast.success('Certificate verified successfully!');
        } else {
          toast.error(`Verification failed: ${response.verification_result.reason}`);
        }
      } else {
        toast.error('Verification failed');
      }
    } catch (error) {
      console.error('Error verifying certificate:', error);
      toast.error('Failed to verify certificate');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    
    setIsSearching(true);
    try {
      const response = await certificateAPI.search({
        cert_type: verificationForm.cert_type || undefined,
        status: 'Valid'
      });
      
      if (response.success) {
        setSearchResults(response.certificates);
        toast.success(`Found ${response.count} certificates`);
      } else {
        toast.error('Search failed');
      }
    } catch (error) {
      console.error('Error searching certificates:', error);
      toast.error('Failed to search certificates');
    } finally {
      setIsSearching(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified':
        return 'text-green-600 bg-green-100';
      case 'rejected':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-yellow-600 bg-yellow-100';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
            <FileText className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Certificate Verification System
          </h1>
          <p className="text-lg text-gray-600">
            Verify government-issued certificates against the master database
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Verification Form */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Verify Certificate
            </h2>
            
            <form onSubmit={handleVerification} className="space-y-4">
              {/* Certificate Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Certificate Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="cert_type"
                  value={verificationForm.cert_type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select certificate type</option>
                  
                  {/* Environmental Certificates */}
                  <optgroup label="🌱 Environmental Certificates">
                    <option value="Pollution NOC">Pollution NOC - Environmental Compliance</option>
                    <option value="Environmental Clearance">Environmental Clearance - Large Projects</option>
                    <option value="Air Consent Certificate">Air Consent Certificate - Air Quality</option>
                    <option value="Water Connection Certificate">Water Connection Certificate - Water Usage</option>
                  </optgroup>
                  
                  {/* Energy & Power Certificates */}
                  <optgroup label="⚡ Energy & Power Certificates">
                    <option value="Energy Clearance">Energy Clearance - Power Projects</option>
                    <option value="Electrical Safety Certificate">Electrical Safety Certificate - Electrical Installations</option>
                    <option value="Fire Safety Certificate">Fire Safety Certificate - Fire Safety</option>
                  </optgroup>
                  
                  {/* Business & Manufacturing Certificates */}
                  <optgroup label="🏭 Business & Manufacturing Certificates">
                    <option value="Factory License">Factory License - Manufacturing Units</option>
                    <option value="GST Registration">GST Registration - Business Operations</option>
                    <option value="MSME Certificate">MSME Certificate - Small Enterprises</option>
                    <option value="Building Completion Certificate">Building Completion Certificate - Construction</option>
                    <option value="Land Use Certificate">Land Use Certificate - Land Utilization</option>
                  </optgroup>
                  
                  {/* Waste Management Certificates */}
                  <optgroup label="♻️ Waste Management Certificates">
                    <option value="Hazardous Waste Authorization">Hazardous Waste Authorization</option>
                    <option value="Bio-Medical Waste Authorization">Bio-Medical Waste Authorization</option>
                    <option value="E-Waste Authorization">E-Waste Authorization</option>
                    <option value="Plastic Waste Authorization">Plastic Waste Authorization</option>
                    <option value="Construction and Demolition Waste Authorization">Construction and Demolition Waste Authorization</option>
                    <option value="Municipal Solid Waste Authorization">Municipal Solid Waste Authorization</option>
                    <option value="Battery Waste Authorization">Battery Waste Authorization</option>
                    <option value="Used Oil Authorization">Used Oil Authorization</option>
                  </optgroup>
                </select>
                <p className="mt-1 text-xs text-gray-500">
                  Select the type of government certificate you want to verify
                </p>
              </div>

              {/* Certificate ID */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Certificate Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="cert_id"
                  value={verificationForm.cert_id}
                  onChange={handleInputChange}
                  placeholder="Enter certificate number"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  value={verificationForm.issued_to_name}
                  onChange={handleInputChange}
                  placeholder="Enter name as shown on certificate"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  value={verificationForm.issued_to_id}
                  onChange={handleInputChange}
                  placeholder="PAN, CIN, GSTIN, Aadhaar, etc."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  value={verificationForm.plant_location}
                  onChange={handleInputChange}
                  placeholder="Enter complete plant address as shown on certificate"
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={isVerifying}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isVerifying ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Verifying...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      Verify Certificate
                    </>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-gray-700 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSearching ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4" />
                      Search Certificates
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Verification Results */}
          <div className="space-y-6">
            {/* Verification Result */}
            {verificationResult && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Verification Result
                </h3>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(verificationResult.status)}
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(verificationResult.status)}`}>
                      {verificationResult.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <p className="text-gray-700">
                    <strong>Reason:</strong> {verificationResult.reason}
                  </p>
                  
                  {verificationResult.details && (
                    <div className="border-t pt-3">
                      <h4 className="font-medium text-gray-900 mb-2">Certificate Details:</h4>
                      <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
                        <p><strong>ID:</strong> {verificationResult.details.cert_id}</p>
                        <p><strong>Type:</strong> {verificationResult.details.cert_type}</p>
                        <p><strong>Issued To:</strong> {verificationResult.details.issued_to_name}</p>
                        <p><strong>Authority:</strong> {verificationResult.details.issuing_authority}</p>
                        <p><strong>Valid From:</strong> {verificationResult.details.valid_from}</p>
                        {verificationResult.details.valid_till && (
                          <p><strong>Valid Till:</strong> {verificationResult.details.valid_till}</p>
                        )}
                        <p><strong>Status:</strong> {verificationResult.details.status}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Available Certificates ({searchResults.length})
                </h3>
                
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {searchResults.map((cert, index) => (
                    <div key={index} className="border rounded-lg p-3 bg-gray-50">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-medium text-gray-900">{cert.cert_type}</span>
                        <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">
                          {cert.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-1">
                        <strong>ID:</strong> {cert.cert_id}
                      </p>
                      <p className="text-sm text-gray-600 mb-1">
                        <strong>Issued To:</strong> {cert.issued_to_name}
                      </p>
                      <p className="text-sm text-gray-600">
                        <strong>Authority:</strong> {cert.issuing_authority}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sample Data Info */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            Sample Certificate Data for Testing
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-blue-800 mb-2">Pollution NOC:</p>
              <p className="text-blue-700">ID: POL0012024001</p>
              <p className="text-blue-700">Company: Green Energy Solutions Ltd</p>
              <p className="text-blue-700">ID: CIN123456789</p>
            </div>
            <div>
              <p className="font-medium text-blue-800 mb-2">Factory License:</p>
              <p className="text-blue-700">ID: FAC0022024001</p>
              <p className="text-blue-700">Company: Solar Power Industries</p>
              <p className="text-blue-700">ID: GSTIN27ABCD1234567Z</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CertificateVerification;
