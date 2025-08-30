import React, { useState } from 'react';
import { 
  FileText, 
  CheckCircle, 
  XCircle, 
  Info,
  Download,
  Camera
} from 'lucide-react';

function DocumentUploadGuide() {
  const [activeTab, setActiveTab] = useState('aadhaar');

  const documentRequirements = {
    aadhaar: {
      title: 'Aadhaar Card',
      icon: '🆔',
      description: 'Government-issued unique identification card',
      required: true,
      format: 'PDF, JPEG, PNG (max 5MB)',
      requirements: [
        'Clear, high-resolution image/scan',
        'All text must be readable',
        'Must show complete Aadhaar number (12 digits)',
        'Must include: Name, Address, Date of Birth, Gender',
        'Document must be authentic (not tampered)',
        'Front and back sides if information is on both'
      ],
      tips: [
        'Use good lighting when taking photo',
        'Ensure no glare or shadows on text',
        'Make sure all corners are visible',
        'Avoid blurry or pixelated images',
        'Check that Aadhaar number is clearly visible'
      ],
      examples: [
        '✅ Good: Clear photo with all text readable',
        '✅ Good: High-resolution scan of original card',
        '❌ Bad: Blurry or low-quality image',
        '❌ Bad: Cropped or incomplete document',
        '❌ Bad: Screenshot from mobile app'
      ]
    },
    pan: {
      title: 'PAN Card',
      icon: '💳',
      description: 'Permanent Account Number card from Income Tax Department',
      required: true,
      format: 'PDF, JPEG, PNG (max 5MB)',
      requirements: [
        'Clear, high-resolution image/scan',
        'All text must be readable',
        'Must show complete PAN number (10 alphanumeric characters)',
        'Must include: Name, Father\'s Name, Date of Birth',
        'Document must be authentic (not tampered)',
        'Front side showing all details clearly'
      ],
      tips: [
        'Ensure PAN number is clearly visible',
        'Check that name matches your registration',
        'Make sure date of birth is readable',
        'Avoid folded or damaged cards',
        'Use white background for better contrast'
      ],
      examples: [
        '✅ Good: Clear image with all details visible',
        '✅ Good: High-quality scan of original card',
        '❌ Bad: Blurry or unclear text',
        '❌ Bad: Damaged or torn card',
        '❌ Bad: Expired or invalid PAN'
      ]
    },
    bank_passbook: {
      title: 'Bank Passbook',
      icon: '🏦',
      description: 'First page of your bank account passbook',
      required: true,
      format: 'PDF, JPEG, PNG (max 5MB)',
      requirements: [
        'Clear, high-resolution image/scan',
        'Must show first page with account details',
        'Must include: Account Holder Name, Account Number, Branch Name, IFSC Code',
        'Account details must match the information you provided',
        'Document must be authentic (not tampered)',
        'Recent passbook (not older than 6 months)'
      ],
      tips: [
        'Ensure account number is clearly visible',
        'Check that IFSC code matches your input',
        'Make sure account holder name is readable',
        'Use good lighting for clear photos',
        'Avoid folded or damaged pages'
      ],
      examples: [
        '✅ Good: Clear image of first page with all details',
        '✅ Good: High-quality scan of passbook page',
        '❌ Bad: Blurry or unclear text',
        '❌ Bad: Wrong page or incomplete information',
        '❌ Bad: Old or outdated passbook'
      ]
    }
  };

  const renderTab = (docType) => {
    const doc = documentRequirements[docType];
    
    return (
      <div className="space-y-6">
        {/* Document Header */}
        <div className="text-center">
          <div className="text-4xl mb-2">{doc.icon}</div>
          <h2 className="text-2xl font-bold text-gray-900">{doc.title}</h2>
          <p className="text-gray-600 mt-2">{doc.description}</p>
          <div className="mt-4 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            <CheckCircle className="w-4 h-4 mr-2" />
            Required Document
          </div>
        </div>

        {/* Format Information */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center">
            <FileText className="w-5 h-5 text-gray-600 mr-2" />
            <span className="font-medium text-gray-900">Accepted Format:</span>
          </div>
          <p className="text-gray-700 mt-1">{doc.format}</p>
        </div>

        {/* Requirements */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
            <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
            Document Requirements
          </h3>
          <ul className="space-y-2">
            {doc.requirements.map((req, index) => (
              <li key={index} className="flex items-start">
                <CheckCircle className="w-4 h-4 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">{req}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Tips */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
            <Info className="w-5 h-5 text-blue-600 mr-2" />
            Upload Tips
          </h3>
          <ul className="space-y-2">
            {doc.tips.map((tip, index) => (
              <li key={index} className="flex items-start">
                <Info className="w-4 h-4 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                <span className="text-gray-700">{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Examples */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
            <Camera className="w-5 h-5 text-purple-600 mr-2" />
            Examples
          </h3>
          <div className="space-y-2">
            {doc.examples.map((example, index) => (
              <div key={index} className="flex items-start">
                {example.startsWith('✅') ? (
                  <CheckCircle className="w-4 h-4 text-green-600 mr-2 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 mr-2 mt-0.5 flex-shrink-0" />
                )}
                <span className="text-gray-700">{example.replace(/^[✅❌]\s*/, '')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Important Notes */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <Info className="w-5 h-5 text-yellow-600 mr-2 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-medium text-yellow-800">Important Notes</h4>
              <ul className="mt-2 text-sm text-yellow-700 space-y-1">
                <li>• All documents are automatically verified using AI and database checks</li>
                <li>• Fake or tampered documents will be automatically rejected</li>
                <li>• KYC verification happens instantly upon successful document validation</li>
                <li>• Address proof is not required as it's verified from other documents</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Document Upload Guide</h1>
        <p className="mt-2 text-gray-600">
          Learn exactly what documents you need to upload for successful KYC verification
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg mb-8">
        {Object.keys(documentRequirements).map((docType) => (
          <button
            key={docType}
            onClick={() => setActiveTab(docType)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === docType
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center justify-center">
              <span className="mr-2">{documentRequirements[docType].icon}</span>
              {documentRequirements[docType].title}
            </div>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        {renderTab(activeTab)}
      </div>

      {/* Download Sample Button */}
      <div className="text-center mt-8">
        <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
          <Download className="w-4 h-4 mr-2" />
          Download Sample Document Templates
        </button>
      </div>
    </div>
  );
}

export default DocumentUploadGuide;
