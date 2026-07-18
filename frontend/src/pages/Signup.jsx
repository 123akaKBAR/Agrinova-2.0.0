import { useState } from 'react';
import { FaLeaf, FaUser, FaEnvelope, FaLock, FaPhone, FaMapMarkerAlt, FaSeedling } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import LanguageSelector from '../components/LanguageSelector';
import axios from 'axios';

const Signup = ({ onLogin, language, setLanguage }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'farmer',
    // Farmer fields
    farmSize: '',
    district: '',
    sector: '',
    crops: [],
    customCrop: '',
    showCustomCropInput: false,
    // Vet fields
    specialization: '',
    bio: '',
    yearsExperience: '',
    whatsappNumber: '',
    // Supplier fields
    businessName: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const districts = [
    'Nyarugenge', 'Gasabo', 'Kicukiro',
    'Nyanza', 'Gisagara', 'Nyaruguru', 'Huye', 'Nyamagabe', 'Ruhango', 'Muhanga', 'Kamonyi',
    'Karongi', 'Rutsiro', 'Rubavu', 'Nyabihu', 'Ngororero', 'Rusizi', 'Nyamasheke',
    'Rulindo', 'Gakenke', 'Musanze', 'Burera', 'Gicumbi',
    'Rwamagana', 'Nyagatare', 'Gatsibo', 'Kayonza', 'Kirehe', 'Ngoma', 'Bugesera'
  ];

  const crops = [
    'Maize', 'Beans', 'Irish Potatoes', 'Bananas', 'Cassava', 'Rice',
    'Sorghum', 'Coffee', 'Tea', 'Tomatoes', 'Chicken', 'Goats', 'Cows', 'Other'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCropToggle = (crop) => {
    if (crop === 'Other') {
      setFormData(prev => ({
        ...prev,
        showCustomCropInput: !prev.showCustomCropInput
      }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      crops: prev.crops.includes(crop)
        ? prev.crops.filter(c => c !== crop)
        : [...prev.crops, crop]
    }));
  };

  const handleCustomCropChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({
      ...prev,
      customCrop: value
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }
    if (!/^[0-9]{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit phone number';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!validateForm()) return;

    setLoading(true);

    // Prepare crops array - include custom crop if provided
    let finalCrops = [...formData.crops];
    if (formData.showCustomCropInput && formData.customCrop.trim()) {
      finalCrops.push(formData.customCrop.trim());
    }

    try {
      const response = await axios.post('http://localhost:5000/api/auth/register', {
        firstName: formData.firstName,
        lastName: formData.lastName,
        username: formData.username,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: formData.role,
        district: formData.district,
        sector: formData.sector,
        crops: finalCrops,
        specialization: formData.specialization,
        bio: formData.bio,
        whatsappNumber: formData.whatsappNumber,
        businessName: formData.businessName
      });

      const user = response.data.user;
      onLogin(user);
      navigate(`/dashboard/${user.role}`);
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Registration failed. Please try again.';
      setErrors({ general: errorMessage });
    } finally {
      setLoading(false);
    }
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

        <div className="auth-card signup-card">
          <div className="avatar-container">
            <div className="avatar-circle">
              <FaLeaf className="avatar-leaf" />
            </div>
          </div>

          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Join AGRINOVA Smart Advisor</p>

          {errors.general && <div className="error-message">{errors.general}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            {/* Role Selection */}
            <div className="input-group">
              <label className="input-label">I am a:</label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="auth-select"
                required
              >
                <option value="farmer">Farmer</option>
                <option value="vet">Veterinarian / Crop Specialist</option>
                <option value="supplier">Supplier / Retailer</option>
              </select>
            </div>

            {/* Common Fields */}
            <div className="form-row">
              <div className="input-group">
                <FaUser className="input-icon" />
                <input
                  type="text"
                  name="firstName"
                  placeholder="First Name"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  className="auth-input"
                />
              </div>

              <div className="input-group">
                <FaUser className="input-icon" />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last Name"
                  value={formData.lastName}
                  onChange={handleChange}
                  required
                  className="auth-input"
                />
              </div>
            </div>

            <div className="input-group">
              <FaUser className="input-icon" />
              <input
                type="text"
                name="username"
                placeholder="Username"
                value={formData.username}
                onChange={handleChange}
                required
                className="auth-input"
              />
            </div>

            <div className="input-group">
              <FaEnvelope className="input-icon" />
              <input
                type="email"
                name="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
                required
                className={`auth-input ${errors.email ? 'input-error' : ''}`}
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="input-group">
              <FaPhone className="input-icon" />
              <input
                type="tel"
                name="phone"
                placeholder="Phone Number (10 digits)"
                value={formData.phone}
                onChange={handleChange}
                required
                className={`auth-input ${errors.phone ? 'input-error' : ''}`}
              />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>

            <div className="input-group">
              <FaLock className="input-icon" />
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
                required
                className={`auth-input ${errors.password ? 'input-error' : ''}`}
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <div className="input-group">
              <FaLock className="input-icon" />
              <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                className={`auth-input ${errors.confirmPassword ? 'input-error' : ''}`}
              />
              {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
            </div>

            {/* Farmer-specific fields */}
            {formData.role === 'farmer' && (
              <>
                <div className="input-group">
                  <FaMapMarkerAlt className="input-icon" />
                  <select
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    className="auth-select"
                    required
                  >
                    <option value="">Select District</option>
                    {districts.map(district => (
                      <option key={district} value={district}>{district}</option>
                    ))}
                  </select>
                </div>

                <div className="input-group">
                  <FaMapMarkerAlt className="input-icon" />
                  <input
                    type="text"
                    name="sector"
                    placeholder="Sector"
                    value={formData.sector}
                    onChange={handleChange}
                    required
                    className="auth-input"
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">Main Crops (select all that apply):</label>
                  <div className="crops-grid">
                    {crops.map(crop => (
                      <button
                        key={crop}
                        type="button"
                        className={`crop-button ${crop === 'Other' ? (formData.showCustomCropInput ? 'selected' : '') : formData.crops.includes(crop) ? 'selected' : ''}`}
                        onClick={() => handleCropToggle(crop)}
                      >
                        {crop}
                      </button>
                    ))}
                  </div>
                  
                  {formData.showCustomCropInput && (
                    <div className="custom-crop-input" style={{ marginTop: '0.75rem' }}>
                      <input
                        type="text"
                        placeholder="Enter your crop (e.g., Wheat, Barley, etc.)"
                        value={formData.customCrop}
                        onChange={handleCustomCropChange}
                        className="auth-input"
                        style={{ paddingLeft: '1rem' }}
                      />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Vet-specific fields */}
            {formData.role === 'vet' && (
              <>
                <div className="input-group">
                  <FaSeedling className="input-icon" />
                  <input
                    type="text"
                    name="specialization"
                    placeholder="Specialization (e.g., Crop pathology - maize & beans)"
                    value={formData.specialization}
                    onChange={handleChange}
                    required
                    className="auth-input"
                  />
                </div>

                <div className="input-group">
                  <FaUser className="input-icon" />
                  <textarea
                    name="bio"
                    placeholder="Bio / Experience"
                    value={formData.bio}
                    onChange={handleChange}
                    className="auth-textarea"
                    rows="3"
                  ></textarea>
                </div>

                <div className="input-group">
                  <FaPhone className="input-icon" />
                  <input
                    type="tel"
                    name="whatsappNumber"
                    placeholder="WhatsApp Number"
                    value={formData.whatsappNumber}
                    onChange={handleChange}
                    required
                    className="auth-input"
                  />
                </div>
              </>
            )}

            {/* Supplier-specific fields */}
            {formData.role === 'supplier' && (
              <div className="input-group">
                <FaUser className="input-icon" />
                <input
                  type="text"
                  name="businessName"
                  placeholder="Business Name"
                  value={formData.businessName}
                  onChange={handleChange}
                  required
                  className="auth-input"
                />
              </div>
            )}

            <button 
              type="submit" 
              className="auth-button"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;