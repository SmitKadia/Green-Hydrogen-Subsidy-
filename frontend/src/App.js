import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Dashboard from './components/dashboard/Dashboard';
import SubsidySelection from './components/subsidy/SubsidySelection';
import CertificateVerification from './components/certificates/CertificateVerification';
import GovernmentPanel from './components/government/GovernmentPanel';
import AdminDashboard from './components/admin/AdminDashboard';
import Layout from './components/layout/Layout';
import AuthFooter from './components/layout/AuthFooter';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Import subsidy form components
import HydrogenPlantSubsidyForm from './components/subsidy/HydrogenPlantSubsidyForm';
import SolarEnergySubsidyForm from './components/subsidy/SolarEnergySubsidyForm';
import EVChargingSubsidyForm from './components/subsidy/EVChargingSubsidyForm';
import WasteToEnergySubsidyForm from './components/subsidy/WasteToEnergySubsidyForm';

function AppRoutes() {
  const { user, isAuthenticated } = useAuth();

  return (
    <Routes>
      {/* Auth pages - no navbar, simple footer */}
      <Route path="/login" element={
        !isAuthenticated ? (
          <div className="min-h-screen bg-gray-50 flex flex-col">
            <main className="flex-1">
              <Login />
            </main>
            <AuthFooter />
          </div>
        ) : <Navigate to="/dashboard" replace />
      } />
      <Route path="/register" element={
        !isAuthenticated ? (
          <div className="min-h-screen bg-gray-50 flex flex-col">
            <main className="flex-1">
              <Register />
            </main>
            <AuthFooter />
          </div>
        ) : <Navigate to="/dashboard" replace />
      } />
      
      {/* Protected pages - with navbar and footer */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Layout>
            <Dashboard />
          </Layout>
        </ProtectedRoute>
      } />
      
      {/* Subsidy routes */}
      <Route path="/subsidy" element={
        <ProtectedRoute>
          <Layout>
            <SubsidySelection />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/subsidy/hydrogen-plant" element={
        <ProtectedRoute>
          <Layout>
            <HydrogenPlantSubsidyForm />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/subsidy/solar-energy" element={
        <ProtectedRoute>
          <Layout>
            <SolarEnergySubsidyForm />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/subsidy/ev-charging" element={
        <ProtectedRoute>
          <Layout>
            <EVChargingSubsidyForm />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/subsidy/waste-to-energy" element={
        <ProtectedRoute>
          <Layout>
            <WasteToEnergySubsidyForm />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/certificates" element={
        <ProtectedRoute>
          <Layout>
            <CertificateVerification />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/government" element={
        <ProtectedRoute>
          <Layout>
            <GovernmentPanel />
          </Layout>
        </ProtectedRoute>
      } />
      <Route path="/admin" element={
        <ProtectedRoute>
          <Layout>
            <AdminDashboard />
          </Layout>
        </ProtectedRoute>
      } />
      
      {/* Default route */}
      <Route path="/" element={
        isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
      } />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
