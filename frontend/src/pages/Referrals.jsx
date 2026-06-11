import { useEffect, useState } from 'react';
import { referralAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FiUsers, FiCopy, FiCheck, FiChevronDown, FiChevronRight, FiGitCommit, FiDollarSign } from 'react-icons/fi';

// Recursive Tree Node Component
const TreeNode = ({ node }) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = node.referrals && node.referrals.length > 0;

  return (
    <div className="tree-node">
      <div className="tree-node-header" onClick={() => setIsOpen(!isOpen)}>
        {hasChildren ? (
          <button className="tree-toggle" type="button">
            {isOpen ? <FiChevronDown size={14} /> : <FiChevronRight size={14} />}
          </button>
        ) : (
          <span style={{ width: '14px', display: 'inline-block', color: 'var(--text-muted)' }}>
            <FiGitCommit size={12} />
          </span>
        )}
        
        <div className="tree-node-info">
          <span className="tree-node-name">{node.fullName}</span>
          <span className="tree-node-email">({node.email})</span>
          <span className="badge badge-completed" style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem' }}>
            Lvl {node.level}
          </span>
          <span className={`badge badge-${node.accountStatus === 'active' ? 'active' : 'cancelled'}`} style={{ fontSize: '0.65rem', padding: '0.15rem 0.4rem' }}>
            {node.accountStatus}
          </span>
        </div>

        {hasChildren && (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {node.totalDownline} downline
          </span>
        )}
      </div>

      {isOpen && hasChildren && (
        <div className="tree-node-children">
          {node.referrals.map((child) => (
            <TreeNode key={child._id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
};

const Referrals = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('directs');
  const [copied, setCopied] = useState(false);
  
  // Data States
  const [directs, setDirects] = useState([]);
  const [tree, setTree] = useState(null);
  const [income, setIncome] = useState([]);
  const [stats, setStats] = useState({ directs: 0, downline: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Referral Income Pagination
  const [incomePage, setIncomePage] = useState(1);
  const [incomePages, setIncomePages] = useState(1);

  const copyRefCode = () => {
    if (!user?.referralCode) return;
    navigator.clipboard.writeText(user.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyRefLink = () => {
    if (!user?.referralCode) return;
    const link = `${window.location.origin}/register?ref=${user.referralCode}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const loadDirects = async () => {
    try {
      const res = await referralAPI.getDirect();
      setDirects(res.data.referrals);
      setStats(prev => ({ ...prev, directs: res.data.count }));
    } catch (err) {
      console.error(err);
    }
  };

  const loadTree = async () => {
    try {
      const res = await referralAPI.getTree();
      setTree(res.data.tree);
      setStats(prev => ({ ...prev, directs: res.data.directCount, downline: res.data.totalDownline }));
    } catch (err) {
      console.error(err);
    }
  };

  const loadIncome = async () => {
    try {
      const res = await referralAPI.getIncome({ page: incomePage, limit: 10 });
      setIncome(res.data.income);
      setIncomePages(res.data.totalPages || 1);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      if (activeTab === 'directs') {
        await loadDirects();
      } else if (activeTab === 'tree') {
        await loadTree();
      } else if (activeTab === 'income') {
        await loadIncome();
      }
      setLoading(false);
    };
    loadData();
  }, [activeTab, incomePage]);

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1.5rem' }}>
        <div>
          <h1>Referral Program</h1>
          <p>Earn multi-level referral commissions by inviting other users to the platform.</p>
        </div>

        {/* Copy Referral links card */}
        {user?.referralCode && (
          <div className="card" style={{ padding: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Share Referral Code</div>
              <strong style={{ color: 'var(--accent-pink)', fontSize: '1.1rem' }}>{user.referralCode}</strong>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button onClick={copyRefCode} className="btn btn-secondary btn-sm" style={{ gap: '0.25rem' }}>
                {copied ? <FiCheck style={{ color: '#10b981' }} /> : <FiCopy />}
                <span>Code</span>
              </button>
              <button onClick={copyRefLink} className="btn btn-primary btn-sm" style={{ gap: '0.25rem' }}>
                {copied ? <FiCheck /> : <FiCopy />}
                <span>Invite Link</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Referral Stats Summary */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Direct Referrals (L1)</span>
            <div className="stat-icon" style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}>
              <FiUsers />
            </div>
          </div>
          <div className="stat-value">{stats.directs}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Total Downline Network (L1-L5)</span>
            <div className="stat-icon" style={{ background: 'rgba(217,70,239,0.1)', color: '#d946ef' }}>
              <FiUsers />
            </div>
          </div>
          <div className="stat-value">{stats.downline}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Level Referral Commission Rates</span>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>
              <FiDollarSign />
            </div>
          </div>
          <div style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>
            L1: <strong>5%</strong> • L2: <strong>3%</strong> • L3: <strong>2%</strong><br />
            L4: <strong>1%</strong> • L5: <strong>0.5%</strong>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button onClick={() => setActiveTab('directs')} className={`tab-btn ${activeTab === 'directs' ? 'active' : ''}`}>Direct Referrals</button>
        <button onClick={() => setActiveTab('tree')} className={`tab-btn ${activeTab === 'tree' ? 'active' : ''}`}>Referral Tree (5 Levels)</button>
        <button onClick={() => setActiveTab('income')} className={`tab-btn ${activeTab === 'income' ? 'active' : ''}`}>Level Income History</button>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card">
          {activeTab === 'directs' && (
            <div className="table-container">
              {directs.length > 0 ? (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Mobile</th>
                      <th>Registration Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {directs.map((ref) => (
                      <tr key={ref._id}>
                        <td style={{ fontWeight: 600 }}>{ref.fullName}</td>
                        <td>{ref.email}</td>
                        <td>{ref.mobile}</td>
                        <td>{new Date(ref.createdAt).toLocaleDateString()}</td>
                        <td>
                          <span className={`badge badge-${ref.accountStatus === 'active' ? 'active' : 'cancelled'}`}>
                            {ref.accountStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <p>You haven't referred any users directly yet. Share your invite link to get started!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'tree' && (
            <div>
              {tree && tree.length > 0 ? (
                <div className="tree-container">
                  {tree.map((node) => (
                    <TreeNode key={node._id} node={node} />
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <p>No network downline network records found. Complete a referral to view your tree.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'income' && (
            <div className="table-container">
              {income.length > 0 ? (
                <>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>From Downline User</th>
                        <th>Referral Level</th>
                        <th>Ref Investment</th>
                        <th>Earning Rate</th>
                        <th>Income Credited</th>
                      </tr>
                    </thead>
                    <tbody>
                      {income.map((item) => (
                        <tr key={item._id}>
                          <td>{new Date(item.date).toLocaleDateString()}</td>
                          <td style={{ fontWeight: 500 }}>{item.generatorId?.fullName || 'Downline User'}</td>
                          <td>
                            <span className="badge badge-completed" style={{ fontSize: '0.7rem' }}>
                              Level {item.level}
                            </span>
                          </td>
                          <td>${item.investmentId?.amount?.toLocaleString() || 'N/A'}</td>
                          <td>{item.percentage}%</td>
                          <td style={{ color: 'var(--success)', fontWeight: 700 }}>+${item.amount.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Pagination */}
                  {incomePages > 1 && (
                    <div className="pagination">
                      <button 
                        onClick={() => setIncomePage(p => Math.max(p - 1, 1))} 
                        disabled={incomePage === 1}
                        className="btn btn-secondary btn-sm"
                      >
                        Prev
                      </button>
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                        Page {incomePage} of {incomePages}
                      </span>
                      <button 
                        onClick={() => setIncomePage(p => Math.min(p + 1, incomePages))} 
                        disabled={incomePage === incomePages}
                        className="btn btn-secondary btn-sm"
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                  <p>No referral income transactions recorded yet.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Referrals;
