import { useState } from 'react';
import { FaHome, FaCloudSun, FaNewspaper, FaRobot, FaStore, FaUserMd, FaBell, FaUser, FaLeaf } from 'react-icons/fa';

const FarmerDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="dashboard-content">
            <div className="welcome-banner">
              <h2>Welcome, {user.firstName}!</h2>
              <p>Here's what's happening on your farm today</p>
            </div>

            <div className="weather-banner">
              <FaCloudSun className="weather-icon" />
              <div className="weather-info">
                <h3>Weather Alert</h3>
                <p>Sunny with light showers expected this afternoon</p>
                <span className="temp">24°C</span>
              </div>
            </div>

            <div className="dashboard-grid">
              <div className="dashboard-card">
                <FaNewspaper className="card-icon" />
                <h3>Latest News</h3>
                <p>New maize disease outbreak reported in Southern Province</p>
                <button className="card-button">Read More</button>
              </div>

              <div className="dashboard-card">
                <FaStore className="card-icon" />
                <h3>Market Prices</h3>
                <p>Maize: 350 RWF/kg ↑</p>
                <button className="card-button">View All</button>
              </div>

              <div className="dashboard-card">
                <FaUserMd className="card-icon" />
                <h3>Vets Near You</h3>
                <p>3 specialists available in your district</p>
                <button className="card-button">Contact</button>
              </div>
            </div>

            <div className="ai-chat-widget">
              <FaRobot className="ai-icon" />
              <div className="ai-content">
                <h4>Need help? Ask AGRINOVA AI</h4>
                <p>Upload a photo of your crop for disease detection</p>
              </div>
            </div>
          </div>
        );

      case 'weather':
        return (
          <div className="dashboard-content">
            <h2>Weather Information</h2>
            <div className="weather-detailed">
              <div className="weather-card">
                <h3>Today</h3>
                <p>24°C - Sunny</p>
                <p>Humidity: 65%</p>
              </div>
              <div className="weather-card">
                <h3>Tomorrow</h3>
                <p>22°C - Light Rain</p>
                <p>Humidity: 80%</p>
              </div>
            </div>
          </div>
        );

      case 'news':
        return (
          <div className="dashboard-content">
            <h2>News & Tips</h2>
            <div className="news-list">
              <div className="news-item">
                <h3>Best practices for maize farming</h3>
                <p>Learn how to increase your yield...</p>
              </div>
            </div>
          </div>
        );

      case 'ai':
        return (
          <div className="dashboard-content">
            <h2>AI Assistant</h2>
            <div className="ai-interface">
              <div className="upload-section">
                <button className="upload-button">Upload Photo</button>
                <button className="camera-button">Open Camera</button>
              </div>
            </div>
          </div>
        );

      case 'marketplace':
        return (
          <div className="dashboard-content">
            <h2>Marketplace</h2>
            <div className="marketplace-controls">
              <input type="text" placeholder="Search products..." className="search-bar" />
              <button className="list-product-btn">List Your Product</button>
            </div>
          </div>
        );

      case 'vets':
        return (
          <div className="dashboard-content">
            <h2>Veterinarians Near You</h2>
            <div className="vets-list">
              <div className="vet-card">
                <h3>Dr. Jean Baptiste</h3>
                <p>Specialization: Crop Pathology</p>
                <button className="contact-btn">Contact via WhatsApp</button>
              </div>
            </div>
          </div>
        );

      case 'notifications':
        return (
          <div className="dashboard-content">
            <h2>Notifications</h2>
            <div className="notifications-list">
              <div className="notification-item">
                <p>Price alert: Maize prices increased</p>
                <span>2 hours ago</span>
              </div>
            </div>
          </div>
        );

      case 'account':
        return (
          <div className="dashboard-content">
            <h2>Account Settings</h2>
            <div className="account-settings">
              <button onClick={onLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const navItems = [
    { id: 'home', icon: FaHome, label: 'Home' },
    { id: 'weather', icon: FaCloudSun, label: 'Weather' },
    { id: 'news', icon: FaNewspaper, label: 'News' },
    { id: 'ai', icon: FaRobot, label: 'AI' },
    { id: 'marketplace', icon: FaStore, label: 'Market' },
    { id: 'vets', icon: FaUserMd, label: 'Vets' },
    { id: 'notifications', icon: FaBell, label: 'Alerts' },
    { id: 'account', icon: FaUser, label: 'Account' },
  ];

  return (
    <div className="dashboard">
      <nav className="sidebar">
        <div className="logo">
          <FaLeaf className="logo-icon" />
          <span>AGRINOVA</span>
        </div>
        <ul className="nav-menu">
          {navItems.map(item => (
            <li key={item.id}>
              <button
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <item.icon className="nav-icon" />
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
};

export default FarmerDashboard;