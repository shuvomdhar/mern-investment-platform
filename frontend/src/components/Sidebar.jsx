import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiGrid, FiTrendingUp, FiBarChart2, FiUsers, FiLogOut, FiCopy, FiCheck } from 'react-icons/fi';
import { useState } from 'react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const [copied, setCopied] = useState(false);

  const copyReferralCode = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside className="sidebar">
      <div>
        <div className="sidebar-logo">
          <FiTrendingUp style={{ color: '#8b5cf6' }} />
          <span>InvestPro</span>
        </div>

        <nav className="sidebar-menu">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <FiGrid size={18} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/investments" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <FiTrendingUp size={18} />
            <span>Investments</span>
          </NavLink>
          <NavLink to="/roi-history" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <FiBarChart2 size={18} />
            <span>ROI History</span>
          </NavLink>
          <NavLink to="/referrals" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <FiUsers size={18} />
            <span>Referrals</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-footer">
        {user && (
          <div className="sidebar-user">
            <div className="user-name">{user.fullName}</div>
            <div className="user-email">{user.email}</div>
            
            {user.referralCode && (
              <div className="referral-share" onClick={copyReferralCode} style={{ cursor: 'pointer' }} title="Click to copy code">
                <span>Ref Code: <code>{user.referralCode}</code></span>
                <button className="btn-copy" type="button">
                  {copied ? <FiCheck size={14} style={{ color: '#10b981' }} /> : <FiCopy size={14} />}
                </button>
              </div>
            )}
          </div>
        )}

        <button onClick={logout} className="btn btn-secondary btn-sm" style={{ width: '100%', gap: '0.5rem' }}>
          <FiLogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
