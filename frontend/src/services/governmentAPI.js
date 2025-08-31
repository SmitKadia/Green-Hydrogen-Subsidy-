import api from './api';

export const governmentAPI = {
  // Get overall statistics
  getStats: async () => {
    try {
      const response = await api.get('/government/stats');
      return response.data;
    } catch (error) {
      console.error('Error fetching government stats:', error);
      throw error;
    }
  },

  // Get all subsidies with user details
  getAllSubsidies: async () => {
    try {
      const response = await api.get('/government/subsidies');
      return response.data.subsidies || [];
    } catch (error) {
      console.error('Error fetching all subsidies:', error);
      throw error;
    }
  },

  // Get all users with their statistics
  getAllUsers: async () => {
    try {
      const response = await api.get('/government/users');
      return response.data.users || [];
    } catch (error) {
      console.error('Error fetching all users:', error);
      throw error;
    }
  },

  // Get all certificates
  getAllCertificates: async () => {
    try {
      const response = await api.get('/government/certificates');
      return response.data.certificates || [];
    } catch (error) {
      console.error('Error fetching all certificates:', error);
      throw error;
    }
  },

  // Update subsidy status
  updateSubsidyStatus: async (subsidyId, newStatus, reason = '') => {
    try {
      const response = await api.put(`/government/subsidies/${subsidyId}/status`, {
        status: newStatus,
        reason: reason
      });
      return response.data;
    } catch (error) {
      console.error('Error updating subsidy status:', error);
      throw error;
    }
  },

  // Verify certificate
  verifyCertificate: async (certId, isVerified, reason = '') => {
    try {
      const response = await api.put(`/government/certificates/${certId}/verify`, {
        verified: isVerified,
        reason: reason
      });
      return response.data;
    } catch (error) {
      console.error('Error verifying certificate:', error);
      throw error;
    }
  },

  // Export data
  exportData: async (type, filters = {}) => {
    try {
      const response = await api.post('/government/export', {
        type: type,
        filters: filters
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting data:', error);
      throw error;
    }
  },

  // Get audit logs
  getAuditLogs: async (filters = {}) => {
    try {
      const response = await api.get('/government/audit-logs', { params: filters });
      return response.data.logs || [];
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      throw error;
    }
  },

  // Get system health
  getSystemHealth: async () => {
    try {
      const response = await api.get('/government/system-health');
      return response.data;
    } catch (error) {
      console.error('Error fetching system health:', error);
      throw error;
    }
  }
};
