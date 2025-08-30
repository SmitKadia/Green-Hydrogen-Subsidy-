import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import KYCForm from './components/kyc/KYCForm';
import HydrogenPlantSubsidyForm from './components/subsidy/HydrogenPlantSubsidyForm';
import SolarEnergySubsidyForm from './components/subsidy/SolarEnergySubsidyForm';
import EVChargingSubsidyForm from './components/subsidy/EVChargingSubsidyForm';
import WasteToEnergySubsidyForm from './components/subsidy/WasteToEnergySubsidyForm';
import SubsidyForm from './components/subsidy/SubsidyForm';
import SubsidySelection from './components/subsidy/SubsidySelection';
import DocumentUploadGuide from './components/kyc/DocumentUploadGuide';
import AdminDashboard from './components/admin/AdminDashboard';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/auth/ProtectedRoute';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {user && <Navbar />}
        <main className="pt-16">
          <Routes>
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/dashboard" />} />
            <Route path="/register" element={!user ? <Register /> : <Navigate to="/dashboard" />} />
            <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} />} />
            
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/kyc" element={
              <ProtectedRoute>
                <KYCForm />
              </ProtectedRoute>
            } />
            
            <Route path="/subsidy" element={
              <ProtectedRoute>
                <SubsidySelection />
              </ProtectedRoute>
            } />
            
            <Route path="/subsidy/apply" element={
              <ProtectedRoute>
                <SubsidyForm />
              </ProtectedRoute>
            } />
            
            <Route path="/subsidy/hydrogen-plant" element={
              <ProtectedRoute>
                <HydrogenPlantSubsidyForm />
              </ProtectedRoute>
            } />
            
            {/* New Subsidy Form Routes */}
            <Route path="/subsidy/solar-energy" element={
              <ProtectedRoute>
                <SolarEnergySubsidyForm />
              </ProtectedRoute>
            } />
            
            <Route path="/subsidy/ev-charging" element={
              <ProtectedRoute>
                <EVChargingSubsidyForm />
              </ProtectedRoute>
            } />
            
            <Route path="/subsidy/waste-to-energy" element={
              <ProtectedRoute>
                <WasteToEnergySubsidyForm />
              </ProtectedRoute>
            } />
            
            <Route path="/document-guide" element={
              <ProtectedRoute>
                <DocumentUploadGuide />
              </ProtectedRoute>
            } />
            
            <Route path="/admin" element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            } />
            

          </Routes>
        </main>
      </div>
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

export default App;
