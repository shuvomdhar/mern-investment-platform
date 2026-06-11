import { useEffect, useState } from 'react';
import { dashboardAPI } from '../services/api';
import { FiTrendingUp, FiBarChart2, FiUsers, FiDollarSign, FiPlay } from 'react-icons/fi';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import axios from 'axios';

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [triggering, setTriggering] = useState(false);
  const [triggerSuccess, setTriggerSuccess] = useState('');

  const fetchDashboardData = async () => {
    try {
      const res = await dashboardAPI.get();
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const triggerCronManually = async () => {
    setTriggering(true);
    setTriggerSuccess('');
    setError('');
    try {
      const res = await axios.post('http://localhost:5000/api/admin/trigger-roi');
      setTriggerSuccess(`Success! ROI processed for ${res.data.result.processed} active investments.`);
      // Reload dashboard metrics
      await fetchDashboardData();
    } catch (err) {
      setError(err.response?.data?.message || 'Manual cron trigger failed.');
    } finally {
      setTriggering(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div className="skeleton" style={{ width: '250px', height: '2.5rem' }} />
          <div className="skeleton" style={{ width: '400px', height: '1.25rem', marginTop: '0.5rem' }} />
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton card-skeleton" />
          ))}
        </div>
        <div className="card skeleton card-skeleton" style={{ height: '350px' }} />
      </div>
    );
  }

  const { dashboard, roiChart, recentROI, recentReferralIncome } = data;

  const chartData = roiChart && roiChart.length > 0
    ? roiChart.map(item => ({ date: item._id, amount: item.dailyROI }))
    : [
        { date: 'No Data', amount: 0 }
      ];

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back! Here's your portfolio summary at a glance.</p>
        </div>
        
        {/* Helper feature: Admin ROI Trigger */}
        <button 
          onClick={triggerCronManually} 
          className="btn btn-secondary btn-sm" 
          disabled={triggering}
          style={{ gap: '0.5rem', border: '1px dashed var(--accent-purple)' }}
          title="Manually simulate midnight ROI credit job for active investments"
        >
          <FiPlay size={14} style={{ color: '#d946ef' }} />
          <span>{triggering ? 'Processing ROI...' : 'Simulate Daily ROI'}</span>
        </button>
      </div>

      {triggerSuccess && <div className="alert alert-success">{triggerSuccess}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Total Invested</span>
            <div className="stat-icon" style={{ background: 'rgba(99,102,241,0.1)', color: '#6366f1' }}>
              <FiTrendingUp />
            </div>
          </div>
          <div className="stat-value">${dashboard.totalInvested.toLocaleString()}</div>
          <div className="stat-label" style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
            {dashboard.activeInvestments} active / {dashboard.completedInvestments} completed
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Daily ROI Earned</span>
            <div className="stat-icon" style={{ background: 'rgba(139,92,246,0.1)', color: '#8b5cf6' }}>
              <FiBarChart2 />
            </div>
          </div>
          <div className="stat-value">${dashboard.totalROIEarned.toFixed(2)}</div>
          <div className="stat-label" style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#10b981' }}>
            Expected today: +${dashboard.todayExpectedROI.toFixed(2)}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Level Referral Income</span>
            <div className="stat-icon" style={{ background: 'rgba(217,70,239,0.1)', color: '#d946ef' }}>
              <FiUsers />
            </div>
          </div>
          <div className="stat-value">${dashboard.totalLevelIncomeEarned.toFixed(2)}</div>
          <div className="stat-label" style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
            Earned from downline referral tree
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Wallet Balance</span>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>
              <FiDollarSign />
            </div>
          </div>
          <div className="stat-value">${dashboard.walletBalance.toFixed(2)}</div>
          <div className="stat-label" style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
            Available for withdrawal / re-investment
          </div>
        </div>
      </div>

      {/* Main Dashboard Layout Grid */}
      <div className="dashboard-grid">
        {/* Earnings Chart */}
        <div className="card">
          <h3>ROI Earnings (Last 30 Days)</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRoi" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f1026', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="amount" name="ROI Earning" stroke="#8b5cf6" strokeWidth={2} fillOpacity={1} fill="url(#colorRoi)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Transactions Side Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Recent Daily ROI</h3>
            {recentROI && recentROI.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentROI.map((roi) => (
                  <div key={roi._id} style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{roi.investmentId?.planName || 'Investment'} ROI</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(roi.date).toLocaleDateString()}</div>
                    </div>
                    <div style={{ fontWeight: 700, color: 'var(--success)' }}>+${roi.amount.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No ROI history found yet.</p>
            )}
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Recent Referral Income</h3>
            {recentReferralIncome && recentReferralIncome.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentReferralIncome.map((inc) => (
                  <div key={inc._id} style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.01)', border: '1px solid var(--glass-border)' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>From {inc.generatorId?.fullName.split(' ')[0]}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Level {inc.level} • {new Date(inc.date).toLocaleDateString()}</div>
                    </div>
                    <div style={{ fontWeight: 700, color: '#d946ef' }}>+${inc.amount.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No referral income received yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
