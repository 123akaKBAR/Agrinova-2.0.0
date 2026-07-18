import { useState } from 'react';
import { FaHome, FaStore, FaComments, FaChartLine, FaUser, FaLeaf } from 'react-icons/fa';

const SupplierDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="dashboard-content">
            <div className="welcome-banner">
              <h2>Welcome, {user.businessName || user.firstName}!</h2>
              <p>Manage your products and connect with buyers</p>
            </div>

            <div className="dashboard-grid">
              <div className="dashboard-card">
                <FaStore className="card-icon" />
                <h3>My Products</h3>
                <p>8 active listings</p>
                <button className="card-button">Manage Products</button>
              </div>

              <div className="dashboard-card">
                <FaComments className="card-icon" />
                <h3>Messages</h3>
                <p>3 new inquiries</p>
                <button className="card-button">View Messages</button>
              </div>

              <div className="dashboard-card">
                <FaChartLine className="card-icon" />
                <h3>Market Prices</h3>
                <p>View current market trends</p>
                <button className="card-button">Check Prices</button>
              </div>
            </div>
          </div>
        );

      case 'marketplace':
        return (
          <div className="dashboard-content">
            <h2>My Products</h2>
            <div className="marketplace-controls">
              <input type="text" placeholder="Search your products..." className="search-bar" />
              <button className="list-product-btn">Add New Product</button>
            </div>
            <div className="products-grid">
              <div className="product-card">
                <h3>Maize Seeds</h3>
                <p>Price: 500 RWF/kg</p>
                <p>Status: Active</p>
                <button className="edit-btn">Edit</button>
              </div>
            </div>
          </div>
        );

      case 'chats':
        return (
          <div className="dashboard-content">
            <h2>Buyer Messages</h2>
            <div className="chats-list">
              <div className="chat-item">
                <div className="chat-avatar">JD</div>
                <div className="chat-info">
                  <h4>John Doe</h4>
                  <p>Interested in maize seeds...</p>
                </div>
                <span className="chat-time">1h ago</span>
              </div>
            </div>
          </div>
        );

      case 'account':
        return (
          <div className="dashboard-content">
            <h2>Account Settings</h2>
            <div className="account-settings">
              <div className="profile-section">
                <h3>Business Information</h3>
                <input type="text" placeholder="Business Name" defaultValue={user.businessName} />
                <input type="tel" placeholder="WhatsApp Number" />
              </div>
              <button onClick={onLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const navItems = [
    { id: 'home', icon: FaHome, label: 'Dashboard' },
    { id: 'marketplace', icon: FaStore, label: 'My Products' },
    { id: 'chats', icon: FaComments, label: 'Messages' },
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

export default SupplierDashboard;