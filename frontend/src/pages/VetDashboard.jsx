import { useState } from 'react';
import { FaHome, FaNewspaper, FaComments, FaUser, FaLeaf } from 'react-icons/fa';

const VetDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('home');

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="dashboard-content">
            <div className="welcome-banner">
              <h2>Welcome, Dr. {user.lastName}!</h2>
              <p>Manage your consultations and share expertise</p>
            </div>

            <div className="dashboard-grid">
              <div className="dashboard-card">
                <FaComments className="card-icon" />
                <h3>Active Chats</h3>
                <p>5 farmers waiting for your response</p>
                <button className="card-button">View Chats</button>
              </div>

              <div className="dashboard-card">
                <FaNewspaper className="card-icon" />
                <h3>My Articles</h3>
                <p>12 articles published</p>
                <button className="card-button">Write New Article</button>
              </div>
            </div>
          </div>
        );

      case 'articles':
        return (
          <div className="dashboard-content">
            <h2>My Articles</h2>
            <button className="create-article-btn">Create New Article</button>
            <div className="articles-list">
              <div className="article-item">
                <h3>Managing Maize Diseases</h3>
                <p>Published 2 days ago</p>
              </div>
            </div>
          </div>
        );

      case 'chats':
        return (
          <div className="dashboard-content">
            <h2>Farmer Consultations</h2>
            <div className="chats-list">
              <div className="chat-item">
                <div className="chat-avatar">JD</div>
                <div className="chat-info">
                  <h4>John Doe</h4>
                  <p>Question about tomato blight...</p>
                </div>
                <span className="chat-time">2h ago</span>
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
                <h3>Profile Information</h3>
                <input type="text" placeholder="Specialization" defaultValue={user.specialization} />
                <textarea placeholder="Bio" defaultValue={user.bio}></textarea>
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
    { id: 'articles', icon: FaNewspaper, label: 'Articles' },
    { id: 'chats', icon: FaComments, label: 'Chats' },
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

export default VetDashboard;