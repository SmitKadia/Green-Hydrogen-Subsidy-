import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { 
  BarChart3, 
  Users, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  MapPin,
  Calendar,
  PieChart,
  Activity
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalSubsidies: 0,
    totalAmountDistributed: 0,
    approvedSubsidies: 0,
    pendingSubsidies: 0,
    rejectedSubsidies: 0,
    addressDuplicates: 0,
    monthlyTrends: [],
    subsidyTypeBreakdown: [],
    topBeneficiaries: []
  });

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAdminStats();
    } else {
      toast.error('Access denied. Admin privileges required.');
    }
  }, [user]);

  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      // In a real app, you'd call admin-specific API endpoints
      // For now, we'll simulate the data
      const mockStats = {
        totalUsers: 1250,
        totalSubsidies: 890,
        totalAmountDistributed: 45000000, // 4.5 crore
        approvedSubsidies: 756,
        pendingSubsidies: 89,
        rejectedSubsidies: 45,
        addressDuplicates: 23,
        monthlyTrends: [
          { month: 'Jan', amount: 3200000, count: 45 },
          { month: 'Feb', amount: 3800000, count: 52 },
          { month: 'Mar', amount: 4200000, count: 58 },
          { month: 'Apr', amount: 3900000, count: 54 },
          { month: 'May', amount: 4500000, count: 62 },
          { month: 'Jun', amount: 4800000, count: 66 }
        ],
        subsidyTypeBreakdown: [
          { type: 'Hydrogen Plant', count: 156, amount: 12000000 },
          { type: 'Solar Energy', count: 234, amount: 9800000 },
          { type: 'EV Charging', count: 189, amount: 6700000 },
          { type: 'Waste to Energy', count: 98, amount: 4500000 }
        ],
        topBeneficiaries: [
          { name: 'Green Energy Corp', subsidies: 3, totalAmount: 2500000 },
          { name: 'Solar Solutions Ltd', subsidies: 2, totalAmount: 1800000 },
          { name: 'EcoTech Industries', subsidies: 2, totalAmount: 1600000 },
          { name: 'Clean Power Co', subsidies: 1, totalAmount: 1200000 }
        ]
      };
      
      setStats(mockStats);
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      toast.error('Failed to fetch admin statistics');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">Admin privileges required to view this dashboard.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600">Government Subsidy Distribution Analysis</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalUsers.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Distributed</p>
                <p className="text-2xl font-bold text-gray-900">₹{(stats.totalAmountDistributed / 10000000).toFixed(1)} Cr</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Subsidies</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalSubsidies.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Address Duplicates</p>
                <p className="text-2xl font-bold text-gray-900">{stats.addressDuplicates}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subsidy Status Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Subsidy Status Overview</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">Approved</span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-3">
                    <div 
                      className="bg-green-600 h-2 rounded-full" 
                      style={{ width: `${(stats.approvedSubsidies / stats.totalSubsidies) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{stats.approvedSubsidies}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">Pending</span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-3">
                    <div 
                      className="bg-yellow-600 h-2 rounded-full" 
                      style={{ width: `${(stats.pendingSubsidies / stats.totalSubsidies) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{stats.pendingSubsidies}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600">Rejected</span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-3">
                    <div 
                      className="bg-red-600 h-2 rounded-full" 
                      style={{ width: `${(stats.rejectedSubsidies / stats.totalSubsidies) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{stats.rejectedSubsidies}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Distribution Trends</h3>
            <div className="space-y-3">
              {stats.monthlyTrends.map((trend, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">{trend.month}</span>
                  <div className="flex items-center space-x-4">
                    <span className="text-sm text-gray-500">{trend.count} subsidies</span>
                    <span className="text-sm font-medium text-gray-900">₹{(trend.amount / 100000).toFixed(1)}L</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Subsidy Type Analysis */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Subsidy Type Distribution</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.subsidyTypeBreakdown.map((type, index) => (
              <div key={index} className="text-center p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">{type.type}</h4>
                <div className="text-2xl font-bold text-blue-600 mb-1">{type.count}</div>
                <div className="text-sm text-gray-600">₹{(type.amount / 100000).toFixed(1)}L</div>
              </div>
            ))}
          </div>
        </div>

        {/* Address Duplicate Analysis */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <MapPin className="h-5 w-5 mr-2 text-red-600" />
            Address-Based Duplicate Analysis
          </h3>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center mb-3">
              <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
              <span className="font-medium text-red-800">Duplicate Detection Active</span>
            </div>
            <p className="text-sm text-red-700 mb-3">
              System automatically detects and prevents duplicate applications based on:
            </p>
            <ul className="text-sm text-red-700 space-y-1 ml-4">
              <li>• Address similarity (70% threshold)</li>
              <li>• Contract period validation (2-3 years)</li>
              <li>• Same subsidy type restrictions</li>
              <li>• Geographic proximity analysis</li>
            </ul>
            <div className="mt-4 p-3 bg-red-100 rounded">
              <p className="text-sm text-red-800">
                <strong>Current Status:</strong> {stats.addressDuplicates} duplicate applications detected and prevented
              </p>
            </div>
          </div>
        </div>

        {/* Top Beneficiaries */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Beneficiaries</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Organization
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Subsidies Received
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Amount
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.topBeneficiaries.map((beneficiary, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {beneficiary.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {beneficiary.subsidies}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      ₹{(beneficiary.totalAmount / 100000).toFixed(1)}L
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
