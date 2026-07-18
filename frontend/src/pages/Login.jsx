import { useState } from 'react';
import { FaLeaf, FaEnvelope, FaLock } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import LanguageSelector from '../components/LanguageSelector';
import axios from 'axios';

const Login = ({ onLogin, language, setLanguage }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showAdminPopup, setShowAdminPopup] = useState(false);
  const [tempUser, setTempUser] = useState(null);
  const [adminFirstName, setAdminFirstName] = useState('');
  const [adminLastName, setAdminLastName] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', {
        email,
        password
      });

      const user = response.data.user;
      
      // Check if user is admin and show confirmation popup
      if (user.role === 'admin') {
        setTempUser(user);
        setShowAdminPopup(true);
        setLoading(false);
        return;
      }
      
      onLogin(user);
      navigate(`/dashboard/${user.role}`);
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Invalid email or password';
      if (errorMessage.toLowerCase().includes('email')) {
        setErrors({ email: errorMessage });
      } else if (errorMessage.toLowerCase().includes('password')) {
        setErrors({ password: errorMessage });
      } else {
        setErrors({ general: errorMessage });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdminConfirm = () => {
    // Validate additional authentication fields
    if (!adminFirstName.trim() || !adminLastName.trim() || !adminUsername.trim()) {
      setAdminAuthError('Please fill in all authentication fields');
      return;
    }

    // Verify the additional authentication matches the admin credentials
    if (
      adminFirstName.toLowerCase() === tempUser.firstName.toLowerCase() &&
      adminLastName.toLowerCase() === tempUser.lastName.toLowerCase() &&
      adminUsername.toLowerCase() === tempUser.username.toLowerCase()
    ) {
      onLogin(tempUser);
      navigate(`/dashboard/${tempUser.role}`);
      setShowAdminPopup(false);
      setTempUser(null);
      setAdminFirstName('');
      setAdminLastName('');
      setAdminUsername('');
      setAdminAuthError('');
    } else {
      setAdminAuthError('Authentication failed. Please check your details and try again.');
    }
  };

  const handleAdminCancel = () => {
    setShowAdminPopup(false);
    setTempUser(null);
    setAdminFirstName('');
    setAdminLastName('');
    setAdminUsername('');
    setAdminAuthError('');
    setLoading(false);
  };

  return (
    <div className="auth-page">
      <div className="auth-background">
        <div className="gradient-circle circle-1"></div>
        <div className="gradient-circle circle-2"></div>
        <div className="gradient-circle circle-3"></div>
      </div>

      <div className="auth-container">
        <div className="language-selector-container">
          <LanguageSelector 
            currentLanguage={language} 
            onSelect={setLanguage}
          />
        </div>

        <div className="auth-card">
          <div className="avatar-container">
            <div className="avatar-circle">
              <FaLeaf className="avatar-leaf" />
            </div>
          </div>

          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Sign in to your AGRINOVA account</p>

          {errors.general && <div className="error-message">{errors.general}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-group">
              <FaEnvelope className="input-icon" />
              <input
                type="email"
                placeholder="Email or Phone"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={`auth-input ${errors.email ? 'input-error' : ''}`}
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="input-group">
              <FaLock className="input-icon" />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={`auth-input ${errors.password ? 'input-error' : ''}`}
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button 
              type="submit" 
              className="auth-button"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              Don't have an account? <Link to="/signup" className="auth-link">Sign up</Link>
            </p>
          </div>
        </div>
      </div>

      {/* Admin Login Confirmation Popup */}
      {showAdminPopup && (
        <div className="popup-overlay">
          <div className="popup-content admin-auth-popup">
            <h2>Admin Access Detected</h2>
            <p>Please provide additional authentication to proceed:</p>
            
            <div className="admin-auth-fields">
              <div className="input-group">
                <input
                  type="text"
                  placeholder="First Name"
                  value={adminFirstName}
                  onChange={(e) => {
                    setAdminFirstName(e.target.value);
                    setAdminAuthError('');
                  }}
                  className={`auth-input ${adminAuthError ? 'input-error' : ''}`}
                />
              </div>
              
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Last Name"
                  value={adminLastName}
                  onChange={(e) => {
                    setAdminLastName(e.target.value);
                    setAdminAuthError('');
                  }}
                  className={`auth-input ${adminAuthError ? 'input-error' : ''}`}
                />
              </div>
              
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Username"
                  value={adminUsername}
                  onChange={(e) => {
                    setAdminUsername(e.target.value);
                    setAdminAuthError('');
                  }}
                  className={`auth-input ${adminAuthError ? 'input-error' : ''}`}
                />
              </div>
              
              {adminAuthError && <div className="error-message">{adminAuthError}</div>}
            </div>
            
            <div className="popup-buttons">
              <button onClick={handleAdminConfirm} className="popup-button confirm-button">
                Verify & Proceed
              </button>
              <button onClick={handleAdminCancel} className="popup-button cancel-button">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;