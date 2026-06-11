import { useEffect, useState } from 'react';
import { investmentAPI } from '../services/api';
import { FiPlus, FiX, FiCalendar, FiPercent, FiTrendingUp } from 'react-icons/fi';

const Investments = () => {
  const [investments, setInvestments] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modal & form states
  const [showModal, setShowModal] = useState(false);
  const [investAmount, setInvestAmount] = useState('');
  const [autoSelectedPlan, setAutoSelectedPlan] = useState(null);

  const fetchInvestments = async () => {
    try {
      const res = await investmentAPI.getAll(filterStatus !== 'all' ? { status: filterStatus } : {});
      setInvestments(res?.data?.investments || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load investments.');
    }
  };

  const fetchPlans = async () => {
    try {
      const res = await investmentAPI.getPlans();
      setPlans(res?.data?.plans || []);
    } catch (err) {
      console.error('Failed to load plans:', err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchInvestments(), fetchPlans()]);
      setLoading(false);
    };
    init();
  }, [filterStatus]);

  // Recalculate preview plan details when amount changes
  useEffect(() => {
    const amt = Number(investAmount);
    if (!amt || amt < 100) {
      setAutoSelectedPlan(null);
      return;
    }

    if (plans && plans.length > 0) {
      // Find the correct plan based on amount boundaries
      let plan = plans[0]; // Starter default
      if (amt >= 25000) {
        plan = plans.find(p => p.name === 'Premium') || plans[2] || plans[0];
      } else if (amt >= 5000) {
        plan = plans.find(p => p.name === 'Growth') || plans[1] || plans[0];
      } else {
        plan = plans.find(p => p.name === 'Starter') || plans[0];
      }
      setAutoSelectedPlan(plan);
    }
  }, [investAmount, plans]);

  const handleCreateInvestment = async (e) => {
    e.preventDefault();
    setError('');

    const amt = Number(investAmount);
    if (isNaN(amt) || amt < 100) {
      return setError('Minimum investment amount is $100.');
    }

    setSubmitting(true);
    try {
      await investmentAPI.create({ amount: amt });
      setInvestAmount('');
      setShowModal(false);
      await fetchInvestments();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create investment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Investments</h1>
          <p>Grow your wealth by subscribing to high-yield investment plans.</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary" style={{ gap: '0.5rem' }}>
          <FiPlus />
          <span>New Investment</span>
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Filter Tabs */}
      <div className="tabs">
        <button onClick={() => setFilterStatus('all')} className={`tab-btn ${filterStatus === 'all' ? 'active' : ''}`}>All</button>
        <button onClick={() => setFilterStatus('active')} className={`tab-btn ${filterStatus === 'active' ? 'active' : ''}`}>Active</button>
        <button onClick={() => setFilterStatus('completed')} className={`tab-btn ${filterStatus === 'completed' ? 'active' : ''}`}>Completed</button>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card">
          <div className="table-container">
            {investments && investments.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Plan Name</th>
                    <th>Amount</th>
                    <th>Daily ROI %</th>
                    <th>Est. Daily ROI</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Progress</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {investments.map((inv) => (
                    <tr key={inv?._id || Math.random()}>
                      <td style={{ fontWeight: 600 }}>{inv?.planName || 'Investment'}</td>
                      <td>${(inv?.amount || 0).toLocaleString()}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-purple)', fontWeight: 600 }}>
                          <FiPercent size={12} />
                          {inv?.dailyROIPercent || 0}%
                        </span>
                      </td>
                      <td style={{ color: 'var(--success)', fontWeight: 600 }}>+${inv?.expectedDailyROI || '0.00'}</td>
                      <td>{inv?.startDate ? new Date(inv.startDate).toLocaleDateString() : 'N/A'}</td>
                      <td>{inv?.endDate ? new Date(inv.endDate).toLocaleDateString() : 'N/A'}</td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: '100px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                            <span>{inv?.daysElapsed || 0} / {inv?.planDuration || 0} days</span>
                            <span>{inv?.progressPercent || 0}%</span>
                          </div>
                          <div style={{ height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                            <div 
                              style={{ 
                                height: '100%', 
                                width: `${inv?.progressPercent || 0}%`, 
                                background: 'var(--primary-gradient)',
                                borderRadius: '3px'
                              }} 
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${inv?.status || 'active'}`}>
                          {inv?.status || 'active'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                <p>No investments found matching this status filter.</p>
                <button onClick={() => setShowModal(true)} className="btn btn-secondary btn-sm" style={{ marginTop: '1rem' }}>
                  Create Your First Investment
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plans Pricing Grid at bottom */}
      <div style={{ marginTop: '3rem' }}>
        <h2 style={{ marginBottom: '1.5rem', background: 'linear-gradient(135deg, #f8fafc 0%, #94a3b8 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Available Tiers</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem' }}>
          {plans && plans.length > 0 ? (
            plans.map((plan) => (
              <div key={plan?.name || Math.random()} className="card" style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column', gap: '1.5rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div>
                  <span className="badge badge-completed" style={{ marginBottom: '0.5rem' }}>{plan?.name || 'Starter'} Tier</span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem', marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{plan?.dailyROIPercent || 0}%</span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>/ daily</span>
                  </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Duration:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>{plan?.duration || 0} Days</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Min Principal:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>${(plan?.minAmount || 0).toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Max Principal:</span>
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {plan?.maxAmount === Infinity || !plan?.maxAmount ? 'Unlimited' : `$${(plan?.maxAmount).toLocaleString()}`}
                    </strong>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div style={{ color: 'var(--text-muted)' }}>Loading pricing tiers...</div>
          )}
        </div>
      </div>

      {/* New Investment Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button onClick={() => setShowModal(false)} className="modal-close"><FiX /></button>
            <h2 style={{ marginBottom: '1.5rem' }}>Create Investment</h2>
            
            <form onSubmit={handleCreateInvestment}>
              <div className="form-group">
                <label htmlFor="investAmount">Investment Principal ($)</label>
                <input
                  id="investAmount"
                  type="number"
                  placeholder="Enter amount (Min $100)"
                  value={investAmount}
                  onChange={(e) => setInvestAmount(e.target.value)}
                  min="100"
                  required
                />
              </div>

              {/* Plan Preview */}
              {autoSelectedPlan ? (
                <div 
                  style={{ 
                    padding: '1rem', 
                    borderRadius: '12px', 
                    backgroundColor: 'rgba(99, 102, 241, 0.05)', 
                    border: '1px solid rgba(99, 102, 241, 0.2)', 
                    marginBottom: '1.5rem',
                    animation: 'fadeIn 0.2s ease-out'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Selected Plan:</span>
                    <strong style={{ color: '#d946ef' }}>{autoSelectedPlan?.name || 'Starter'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Daily ROI Rate:</span>
                    <strong>{autoSelectedPlan?.dailyROIPercent || 0}%</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Lock-in Duration:</span>
                    <strong>{autoSelectedPlan?.duration || 0} Days</strong>
                  </div>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--glass-border)', margin: '0.75rem 0' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Est. Daily Payout:</span>
                    <strong style={{ color: 'var(--success)' }}>
                      +${((Number(investAmount) * (autoSelectedPlan?.dailyROIPercent || 0)) / 100).toFixed(2)}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Est. Total Yield:</span>
                    <strong style={{ color: 'var(--success)' }}>
                      +${(((Number(investAmount) * (autoSelectedPlan?.dailyROIPercent || 0)) / 100) * (autoSelectedPlan?.duration || 0)).toFixed(2)}
                    </strong>
                  </div>
                </div>
              ) : investAmount && Number(investAmount) < 100 ? (
                <div className="alert alert-error" style={{ marginBottom: '1.5rem', padding: '0.5rem 1rem' }}>
                  Minimum investment is $100.
                </div>
              ) : null}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting || !autoSelectedPlan}>
                  {submitting ? 'Creating...' : 'Confirm Subscription'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Investments;
