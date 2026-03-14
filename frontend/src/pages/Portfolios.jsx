import React from 'react';
import { Link } from 'react-router-dom';
import { usePortfoliosStore, useUIStore } from '../store';

function Portfolios() {
  const { portfolios, fetchPortfolios, deletePortfolio } = usePortfoliosStore();
  const { addToast } = useUIStore();
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    loadPortfolios();
  }, []);

  const loadPortfolios = async () => {
    setLoading(true);
    await fetchPortfolios(1);
    setLoading(false);
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;
    
    try {
      await deletePortfolio(id);
      addToast('Portfolio deleted successfully', 'success');
      loadPortfolios();
    } catch (error) {
      addToast('Failed to delete portfolio', 'error');
    }
  };

  const portfolioList = portfolios || [];

  return (
    <div className="main-content">
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: 'var(--space-8)'
      }}>
        <div>
          <h1 className="page-title">Portfolios</h1>
          <p className="page-subtitle">Manage and track your mutual fund portfolios</p>
        </div>
        <Link to="/portfolios/create" className="btn btn-primary">
          + Create Portfolio
        </Link>
      </div>

      {loading ? (
        <div className="card">
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        </div>
      ) : portfolioList.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📁</div>
            <h3 className="empty-state-title">No portfolios yet</h3>
            <p className="empty-state-text">Create your first portfolio to start backtesting</p>
            <Link to="/portfolios/create" className="btn btn-primary">
              Create Portfolio
            </Link>
          </div>
        </div>
      ) : (
        <div className="portfolio-grid">
          {portfolioList.map((portfolio) => (
            <div key={portfolio.portfolio_id} className="portfolio-card">
              <Link to={`/portfolios/${portfolio.portfolio_id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="portfolio-card-header">
                  <div style={{ flex: 1 }}>
                    <h3 className="portfolio-name">{portfolio.portfolio_name}</h3>
                    <p className="portfolio-description">{portfolio.description || 'No description'}</p>
                  </div>
                </div>
                <div className="portfolio-stats">
                  <div className="stat">
                    <div className="stat-label">Funds</div>
                    <div className="stat-value">{(portfolio.holdings || []).length}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-label">Allocation</div>
                    <div className="stat-value">
                      {(portfolio.holdings || []).reduce((acc, h) => acc + (h.allocation_percentage || 0), 0).toFixed(0)}%
                    </div>
                  </div>
                </div>
              </Link>
              <div style={{ 
                display: 'flex', 
                gap: 'var(--space-2)', 
                marginTop: 'var(--space-4)', 
                paddingTop: 'var(--space-4)', 
                borderTop: '1px solid var(--gray-100)' 
              }}>
                <Link to={`/portfolios/${portfolio.portfolio_id}`} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                  View Details
                </Link>
                <button 
                  className="btn btn-danger btn-sm btn-icon"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDelete(portfolio.portfolio_id, portfolio.portfolio_name);
                  }}
                  title="Delete portfolio"
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Portfolios;
