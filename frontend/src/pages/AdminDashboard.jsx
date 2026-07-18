import { useState } from 'react';
import { FaHome, FaUsers, FaChartBar, FaNewspaper, FaCog, FaLeaf } from 'react-icons/fa';

const AdminDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="dashboard-content">
            <div className="welcome-banner">
              <h2>Admin Dashboard</h2>
              <p>Welcome, {user.firstName}! Platform overview and management</p>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Users</h3>
                <p className="stat-number">1,234</p>
              </div>
              <div className="stat-card">
                <h3>Farmers</h3>
                <p className="stat-number">1,150</p>
              </div>
              <div className="stat-card">
                <h3>Vets</h3>
                <p className="stat-number">45</p>
              </div>
              <div className="stat-card">
                <h3>Suppliers</h3>
                <p className="stat-number">39</p>
              </div>
            </div>

            <div className="dashboard-grid">
              <div className="dashboard-card">
                <FaUsers className="card-icon" />
                <h3>User Management</h3>
                <p>View and manage all users</p>
                <button className="card-button">Manage Users</button>
              </div>

              <div className="dashboard-card">
                <FaChartBar className="card-icon" />
                <h3>Analytics</h3>
                <p>Platform usage statistics</p>
                <button className="card-button">View Analytics</button>
              </div>

              <div className="dashboard-card">
                <FaNewspaper className="card-icon" />
                <h3>Content Management</h3>
                <p>Manage articles and news</p>
                <button className="card-button">Manage Content</button>
              </div>
            </div>
          </div>
        );

      case 'users':
        return (
          <div className="dashboard-content">
            <h2>User Management</h2>
            <div className="users-table">
              <div className="table-header">
                <span>Name</span>
                <span>Email</span>
                <span>Role</span>
                <span>Actions</span>
              </div>
              <div className="table-row">
                <span>John Doe</span>
                <span>john@example.com</span>
                <span>Farmer</span>
                <button className="action-btn">View</button>
              </div>
            </div>
          </div>
        );

      case 'analytics':
        return (
          <div className="dashboard-content">
            <h2>Analytics</h2>
            <div className="analytics-grid">
              <div className="analytics-card">
                <h3>User Growth</h3>
                <p>+15% this month</p>
              </div>
              <div className="analytics-card">
                <h3>Active Users</h3>
                <p>892 online today</p>
              </div>
            </div>
          </div>
        );

      case 'content':
        return (
          <div className="dashboard-content">
            <h2>Content Management</h2>
            <button className="create-article-btn">Add New Article</button>
            <div className="articles-list">
              <div className="article-item">
                <h3>Best Maize Farming Practices</h3>
                <p>Published 3 days ago</p>
                <button className="edit-btn">Edit</button>
              </div>
            </div>
          </div>
        );

      case 'settings':
        return (
          <div className="dashboard-content">
            <h2>Admin Settings</h2>
            <div className="settings-section">
              <h3>Platform Configuration</h3>
              <input type="text" placeholder="Platform Name" defaultValue="AGRINOVA" />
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
    { id: 'users', icon: FaUsers, label: 'Users' },
    { id: 'analytics', icon: FaChartBar, label: 'Analytics' },
    { id: 'content', icon: FaNewspaper, label: 'Content' },
    { id: 'settings', icon: FaCog, label: 'Settings' },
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

export default AdminDashboard;