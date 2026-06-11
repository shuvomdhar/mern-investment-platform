import { useEffect, useState } from 'react';
import { roiAPI } from '../services/api';
import { FiChevronLeft, FiChevronRight, FiPercent } from 'react-icons/fi';

const ROIHistory = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  const fetchROIHistory = async () => {
    setLoading(true);
    try {
      const res = await roiAPI.getHistory({ page, limit: 15 });
      setHistory(res.data.history);
      setTotalPages(res.data.totalPages || 1);
      setTotalRecords(res.data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch ROI history records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchROIHistory();
  }, [page]);

  return (
    <div>
      <div className="page-header">
        <h1>ROI Credit History</h1>
        <p>View your daily returns history generated from active investment capital.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="spinner" />
      ) : (
        <div className="card">
          <div className="table-container">
            {history.length > 0 ? (
              <>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Plan Type</th>
                      <th>Principal Amount</th>
                      <th>Daily ROI %</th>
                      <th>ROI Credited</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((record) => (
                      <tr key={record._id}>
                        <td>{new Date(record.date).toLocaleDateString()}</td>
                        <td style={{ fontWeight: 600 }}>{record.investmentId?.planName || 'Starter'}</td>
                        <td>${(record.investmentId?.amount || 0).toLocaleString()}</td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--accent-purple)', fontWeight: 600 }}>
                            <FiPercent size={12} />
                            {record.dailyROIPercent || record.investmentId?.dailyROIPercent}%
                          </span>
                        </td>
                        <td style={{ color: 'var(--success)', fontWeight: 700 }}>+${record.amount.toFixed(2)}</td>
                        <td>
                          <span className="badge badge-active" style={{ fontSize: '0.7rem' }}>
                            {record.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="pagination">
                    <button 
                      onClick={() => setPage(p => Math.max(p - 1, 1))} 
                      disabled={page === 1}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.5rem' }}
                    >
                      <FiChevronLeft size={16} />
                    </button>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      Page {page} of {totalPages} ({totalRecords} records)
                    </span>
                    <button 
                      onClick={() => setPage(p => Math.min(p + 1, totalPages))} 
                      disabled={page === totalPages}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.5rem' }}
                    >
                      <FiChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                <p>No ROI payments recorded yet. ROI triggers daily for active investments.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ROIHistory;
