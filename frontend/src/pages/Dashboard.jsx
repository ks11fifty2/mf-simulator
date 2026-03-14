import React from 'react';
import { Link } from 'react-router-dom';
import { usePortfoliosStore } from '../store';

function StatCard({ title, value, type = 'primary' }) {
  const gradients = {
    primary: 'linear-gradient(135deg, #4f46e5, #4338ca)',
    secondary: 'linear-gradient(135deg, #0891b2, #0e7490)',
    accent: 'linear-gradient(135deg, #d97706, #b45309)',
    success: 'linear-gradient(135deg, #059669, #047857)'
  };

  return (
    <div style={{ 
      background: gradients[type] || gradients.primary,
      borderRadius: 'var(--radius-md)',
      padding: 'var(--space-5)',
      color: 'white',
      boxShadow: 'var(--shadow-md)'
    }}>
      <div style={{ fontSize: '0.813rem', opacity: 0.9, marginBottom: 'var(--space-2)', fontWeight: 500 }}>{title}</div>
      <div style={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.025em' }}>{value}</div>
    </div>
  );
}

function Dashboard() {
  const { portfolios, fetchPortfolios } = usePortfoliosStore();
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    fetchPortfolios(1).then(() => setLoaded(true));
  }, []);

  const portfolioList = portfolios || [];
  const totalPortfolios = portfolioList.length;
  const totalFunds = portfolioList.reduce((acc, p) => acc + (p.holdings || []).length, 0);

  return (
    <div className="main-content">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your mutual fund portfolios</p>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <StatCard title="Total Portfolios" value={totalPortfolios} />
        <StatCard title="Total Funds" value={totalFunds} type="secondary" />
        <StatCard title="Total Invested" value="₹0" type="success" />
        <StatCard title="Current Value" value="₹0" type="accent" />
      </div>

      <div className="card" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card-header">
          <h2 className="card-title">Your Portfolios</h2>
          <Link to="/portfolios/create" className="btn btn-primary btn-sm">+ Create New</Link>
        </div>

        {totalPortfolios === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <h3 className="empty-state-title">No portfolios yet</h3>
            <p className="empty-state-text">Create your first portfolio to start tracking and backtesting</p>
            <Link to="/portfolios/create" className="btn btn-primary">Create Portfolio</Link>
          </div>
        ) : (
          <div className="portfolio-grid">
            {portfolioList.map((portfolio) => (
              <Link to={`/portfolios/${portfolio.portfolio_id}`} key={portfolio.portfolio_id} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="portfolio-card">
                  <div className="portfolio-card-header">
                    <div style={{ flex: 1 }}>
                      <h3 className="portfolio-name">{portfolio.portfolio_name}</h3>
                      <p className="portfolio-description">{portfolio.description || 'No description'}</p>
                    </div>
                    <span className="badge badge-sip">{(portfolio.holdings || []).length} funds</span>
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
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
