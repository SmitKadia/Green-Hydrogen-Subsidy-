import React from 'react';
import { CreditCard } from 'lucide-react';

function AuthFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-white py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <div className="flex items-center space-x-2">
            <div className="h-6 w-6 bg-primary-600 rounded-lg flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold">SubsidyPay</span>
          </div>
          <div className="text-gray-400 text-sm">
            © {currentYear} SubsidyPay. Government of India Initiative.
          </div>
        </div>
      </div>
    </footer>
  );
}

export default AuthFooter;
