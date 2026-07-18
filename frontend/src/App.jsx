import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import LoadingScreen from './components/LoadingScreen'
import Login from './pages/Login'
import Signup from './pages/Signup'
import FarmerDashboard from './pages/FarmerDashboard'
import VetDashboard from './pages/VetDashboard'
import SupplierDashboard from './pages/SupplierDashboard'
import AdminDashboard from './pages/AdminDashboard'
import './App.css'

function AppContent() {
  const { user, login, logout } = useAuth();
  const [showLoading, setShowLoading] = useState(true);
  const [language, setLanguage] = useState('en');

  const handleLoadingComplete = () => {
    setShowLoading(false);
  };

  return (
    <>
      {showLoading && <LoadingScreen onComplete={handleLoadingComplete} />}
      
      {!showLoading && (
        <Routes>
          <Route 
            path="/login" 
            element={
              user ? <Navigate to={`/dashboard/${user.role}`} /> : 
              <Login onLogin={login} language={language} setLanguage={setLanguage} />
            } 
          />
          <Route 
            path="/signup" 
            element={
              user ? <Navigate to={`/dashboard/${user.role}`} /> : 
              <Signup onLogin={login} language={language} setLanguage={setLanguage} />
            } 
          />
          <Route 
            path="/dashboard/farmer" 
            element={
              user?.role === 'farmer' ? <FarmerDashboard user={user} onLogout={logout} /> : 
              <Navigate to="/login" />
            } 
          />
          <Route 
            path="/dashboard/vet" 
            element={
              user?.role === 'vet' ? <VetDashboard user={user} onLogout={logout} /> : 
              <Navigate to="/login" />
            } 
          />
          <Route 
            path="/dashboard/supplier" 
            element={
              user?.role === 'supplier' ? <SupplierDashboard user={user} onLogout={logout} /> : 
              <Navigate to="/login" />
            } 
          />
          <Route 
            path="/dashboard/admin" 
            element={
              user?.role === 'admin' ? <AdminDashboard user={user} onLogout={logout} /> : 
              <Navigate to="/login" />
            } 
          />
          <Route 
            path="/" 
            element={<Navigate to={user ? `/dashboard/${user.role}` : "/login"} />} 
          />
        </Routes>
      )}
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  )
}

export default App