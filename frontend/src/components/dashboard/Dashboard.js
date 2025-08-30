import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { subsidyAPI, systemAPI } from '../../services/api';
import { 
  User, 
  Shield, 
  FileText, 
  CreditCard, 
  CheckCircle, 
  AlertCircle,
  Leaf
} from 'lucide-react';
import toast from 'react-hot-toast';

function Dashboard() {
  const { user, updateUser } = useAuth();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Get user subsidies
      const subsidiesResponse = await subsidyAPI.getAll();
      const subsidies = subsidiesResponse || [];
      
      // Get system status
      const systemResponse = await systemAPI.getStatus();
      
      // Create dashboard data structure
      const dashboardData = {
        user: user,
        subsidies: subsidies,
        system_status: systemResponse,
        total_applications: subsidies.length,
        approved_subsidies: subsidies.filter(s => s.status === 'approved').length,
        pending_subsidies: subsidies.filter(s => s.status === 'pending').length,
        total_subsidy_amount: subsidies
          .filter(s => s.status === 'approved')
          .reduce((sum, s) => sum + (s.subsidy_amount || 0), 0)
      };
      
      setDashboardData(dashboardData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };



  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.name}! 👋
        </h1>
        <p className="mt-2 text-gray-600">
          Here's an overview of your subsidy applications and account status.
        </p>
        
        {/* Automated System Status */}
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-blue-600" />
              </div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">
                🤖 Automated System Active
              </h3>
              <p className="text-sm text-blue-700">
                KYC verification and subsidy approval happen automatically based on data validation
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* KYC Status */}
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                user?.kyc_status === 'verified' ? 'bg-success-100' : 
                user?.kyc_status === 'pending' ? 'bg-warning-100' : 'bg-danger-100'
              }`}>
                <Shield className={`h-6 w-6 ${
                  user?.kyc_status === 'verified' ? 'text-success-600' : 
                  user?.kyc_status === 'pending' ? 'text-warning-600' : 'text-danger-600'
                }`} />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">KYC Status</p>
              <p className={`text-lg font-semibold ${
                user?.kyc_status === 'verified' ? 'text-success-600' : 
                user?.kyc_status === 'pending' ? 'text-warning-600' : 'text-danger-600'
              }`}>
                {user?.kyc_status === 'verified' ? 'Verified' : 
                 user?.kyc_status === 'pending' ? 'Pending' : 'Rejected'}
              </p>
            </div>
          </div>
        </div>

        {/* Total Applications */}
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center">
                <FileText className="h-6 w-6 text-primary-600" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Applications</p>
              <p className="text-lg font-semibold text-gray-900">
                {dashboardData?.total_applications || 0}
              </p>
            </div>
          </div>
        </div>



        {/* Approved Applications */}
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-lg bg-success-100 flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-success-600" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Approved</p>
              <p className="text-lg font-semibold text-success-600">
                {dashboardData?.approved_subsidies || 0}
              </p>
            </div>
          </div>
        </div>

        {/* Total Subsidies Received */}
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                <CreditCard className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Received</p>
              <p className="text-lg font-semibold text-green-600">
                ₹{dashboardData?.total_subsidy_amount?.toLocaleString() || '0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Subsidy Summary Section */}
      {dashboardData?.total_applications > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Subsidy Summary</h2>
          <div className="card bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">{dashboardData?.total_applications || 0}</div>
                <div className="text-sm text-blue-700">Total Applications</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">₹{dashboardData?.total_subsidy_amount?.toLocaleString() || '0'}</div>
                <div className="text-sm text-green-700">Total Received</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">{dashboardData?.approved_subsidies || 0}</div>
                <div className="text-sm text-blue-700">Approved</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-yellow-600">{dashboardData?.pending_subsidies || 0}</div>
                <div className="text-sm text-yellow-700">Pending</div>
              </div>
            </div>
            {dashboardData?.total_subsidy_amount > 0 && (
              <div className="mt-6 p-4 bg-blue-100 rounded-lg">
                <div className="text-center text-sm text-blue-800">
                  <strong>🎉 Congratulations!</strong> You have received ₹{dashboardData?.total_subsidy_amount?.toLocaleString()} in total subsidies. 
                  Multiple applications are allowed for different subsidy types.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {user?.kyc_status !== 'verified' && (
            <Link
              to="/kyc"
              className="card hover:shadow-medium transition-shadow duration-200 cursor-pointer"
            >
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-primary-600" />
                </div>
                <div className="ml-3">
                  <p className="font-medium text-gray-900">Complete KYC</p>
                  <p className="text-sm text-gray-500">Verify your identity</p>
                </div>
              </div>
            </Link>
          )}
          
                     <Link
             to="/subsidy"
             className="card hover:shadow-medium transition-shadow duration-200 cursor-pointer"
           >
             <div className="flex items-center">
               <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                 <Leaf className="h-5 w-5 text-green-600" />
               </div>
               <div className="ml-3">
                 <p className="font-medium text-gray-900">View All Subsidies</p>
                 <p className="text-sm text-gray-500">Choose from multiple subsidy types</p>
               </div>
             </div>
           </Link>


        </div>
      </div>

      

      {/* KYC Alert */}
      {user?.kyc_status !== 'verified' && (
        <div className="card border-l-4 border-warning-400 bg-warning-50">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-warning-400" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-warning-800">
                KYC Verification Required
              </h3>
              <div className="mt-2 text-sm text-warning-700">
                <p>
                  You need to complete your KYC verification before applying for subsidies. 
                  This helps us verify your identity and prevent fraud.
                </p>
              </div>
              <div className="mt-4">
                <Link
                  to="/kyc"
                  className="btn-warning text-sm"
                >
                  Complete KYC Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
