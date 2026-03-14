import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { usePortfoliosStore, useUIStore } from '../store';

function PortfolioDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedPortfolio, fetchPortfolio, backtestPortfolio, deleteHolding } = usePortfoliosStore();
  const { addToast } = useUIStore();
  const [backtest, setBacktest] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [fetching, setFetching] = React.useState(true);

  React.useEffect(() => {
    loadPortfolio();
  }, [id]);

  const loadPortfolio = async () => {
    setFetching(true);
    await fetchPortfolio(id);
    setFetching(false);
  };

  const runBacktest = async () => {
    setLoading(true);
    try {
      const result = await backtestPortfolio(id);
      setBacktest(result);
      addToast('Backtest completed successfully', 'success');
    } catch (error) {
      addToast('Failed to run backtest: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteHolding = async (isin, fundName) => {
    if (!confirm(`Remove ${fundName} from portfolio?`)) return;
    
    try {
      await deleteHolding(id, isin);
      addToast('Holding removed successfully', 'success');
      loadPortfolio();
      setBacktest(null);
    } catch (error) {
      addToast('Failed to remove holding', 'error');
    }
  };

  if (fetching) {
    return (
      <div className="main-content">
        <div className="loading-container">
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!selectedPortfolio) {
    return (
      <div className="main-content">
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/portfolios')} style={{ marginBottom: 'var(--space-4)' }}>
          ← Back to Portfolios
        </button>
        <div className="card">
          <div className="empty-state">
            <h3 style={{ color: 'var(--text-primary)' }}>Portfolio not found</h3>
          </div>
        </div>
      </div>
    );
  }

  const holdings = selectedPortfolio.holdings || [];
  const totalAllocation = holdings.reduce((acc, h) => acc + (h.allocation_percentage || 0), 0);

  return (
    <div className="main-content">
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/portfolios')} style={{ marginBottom: 'var(--space-4)' }}>
          ← Back to Portfolios
        </button>
        <h1 className="page-title" style={{ marginBottom: 'var(--space-2)' }}>{selectedPortfolio.portfolio_name}</h1>
        <p className="page-subtitle">{selectedPortfolio.description || 'No description'}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-title">Total Funds</div>
          <div className="stat-card-value">{holdings.length}</div>
        </div>
        <div className="stat-card secondary">
          <div className="stat-card-title">Total Allocation</div>
          <div className="stat-card-value">{totalAllocation.toFixed(0)}%</div>
        </div>
        {backtest && (
          <>
            <div className="stat-card accent">
              <div className="stat-card-title">Total Returns</div>
              <div className="stat-card-value">{backtest.returns_percentage?.toFixed(2)}%</div>
            </div>
            <div className="stat-card" style={{ background: 'linear-gradient(135deg, #059669, #047857)' }}>
              <div className="stat-card-title">XIRR</div>
              <div className="stat-card-value">{backtest.xirr?.toFixed(2)}%</div>
            </div>
          </>
        )}
      </div>

      <div className="grid grid-2" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Holdings</h2>
            {totalAllocation !== 100 && holdings.length > 0 && (
              <span style={{ color: 'var(--danger)', fontSize: '0.813rem', fontWeight: 500 }}>
                Total: {totalAllocation.toFixed(0)}%
              </span>
            )}
          </div>
          {holdings.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No holdings added yet</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="holdings-table">
                <thead>
                  <tr>
                    <th>Fund</th>
                    <th>Allocation</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding) => (
                    <tr key={holding.isin}>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{holding.fund_name || holding.isin}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{holding.isin}</div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{holding.allocation_percentage}%</span>
                      </td>
                      <td>
                        <span className={`badge badge-${holding.investment_type.toLowerCase()}`}>{holding.investment_type}</span>
                      </td>
                      <td style={{ fontSize: '0.813rem', color: 'var(--text-secondary)' }}>
                        ₹{holding.investment_type === 'LUMPSUM' 
                          ? (holding.lumpsum_amount || 0).toLocaleString('en-IN') 
                          : `${(holding.sip_amount || 0).toLocaleString('en-IN')}/${(holding.sip_frequency || 'M').substring(0,1)}`
                        }
                      </td>
                      <td>
                        <button 
                          className="btn btn-danger btn-sm" 
                          onClick={() => handleDeleteHolding(holding.isin, holding.fund_name || holding.isin)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Backtest Results</h2>
            <button 
              className="btn btn-primary btn-sm" 
              onClick={runBacktest}
              disabled={loading || holdings.length === 0}
            >
              {loading ? 'Running...' : 'Run Backtest'}
            </button>
          </div>
          {backtest ? (
            <div>
              <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 'var(--space-4)' }}>
                <div style={{ 
                  padding: 'var(--space-4)', 
                  background: 'var(--gray-50)', 
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)'
                }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 'var(--space-1)', fontWeight: 500 }}>Invested</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    ₹{(backtest.total_invested || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div style={{ 
                  padding: 'var(--space-4)', 
                  background: 'var(--gray-50)', 
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)'
                }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 'var(--space-1)', fontWeight: 500 }}>Current Value</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    ₹{(backtest.current_value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
              {backtest.history && backtest.history.length > 0 && (
                <div className="chart-container" style={{ height: '280px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={backtest.history}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#6b7280' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}K`} />
                      <Tooltip 
                        formatter={(value) => [`₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 'Value']}
                        contentStyle={{ 
                          background: 'white', 
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          fontSize: '0.813rem'
                        }}
                      />
                      <Line type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={2.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
              <div style={{ fontSize: '2rem', marginBottom: 'var(--space-3)' }}>📈</div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Run a backtest to see performance analysis</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PortfolioDetail;
