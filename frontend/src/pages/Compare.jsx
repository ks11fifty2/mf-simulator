import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { usePortfoliosStore, useComparisonStore, useUIStore } from '../store';

function Compare() {
  const { portfolios, fetchPortfolios } = usePortfoliosStore();
  const { selectedPortfolioIds, togglePortfolioSelection, clearSelection, comparePortfolios, comparisonResult, clearResult, loading } = useComparisonStore();
  const { addToast } = useUIStore();
  const [chartData, setChartData] = React.useState([]);

  React.useEffect(() => {
    fetchPortfolios(1);
  }, []);

  const portfolioList = portfolios || [];

  const handleCompare = async () => {
    if (selectedPortfolioIds.length < 2) {
      addToast('Select at least 2 portfolios to compare', 'error');
      return;
    }

    try {
      const result = await comparePortfolios();
      setChartData(result.chart_data || []);
      addToast('Comparison completed successfully', 'success');
    } catch (error) {
      addToast('Failed to compare portfolios', 'error');
    }
  };

  const handleClear = () => {
    clearSelection();
    clearResult();
    setChartData([]);
  };

  const colors = ['#4f46e5', '#0891b2', '#d97706', '#dc2626', '#7c3aed', '#059669'];

  return (
    <div className="main-content">
      <div className="page-header">
        <h1 className="page-title">Compare Portfolios</h1>
        <p className="page-subtitle">Select multiple portfolios to compare their performance</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Select Portfolios</h2>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button 
              className="btn btn-secondary btn-sm" 
              onClick={handleClear}
              disabled={selectedPortfolioIds.length === 0 && !comparisonResult}
            >
              Clear All
            </button>
            <button 
              className="btn btn-primary btn-sm" 
              onClick={handleCompare}
              disabled={selectedPortfolioIds.length < 2 || loading}
            >
              {loading ? 'Comparing...' : `Compare (${selectedPortfolioIds.length})`}
            </button>
          </div>
        </div>

        <div className="comparison-grid">
          {portfolioList.map((portfolio) => (
            <div
              key={portfolio.portfolio_id}
              className={`comparison-item ${selectedPortfolioIds.includes(portfolio.portfolio_id) ? 'selected' : ''}`}
              onClick={() => togglePortfolioSelection(portfolio.portfolio_id)}
            >
              <input
                type="checkbox"
                className="comparison-checkbox"
                checked={selectedPortfolioIds.includes(portfolio.portfolio_id)}
                onChange={() => {}}
              />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                  {portfolio.portfolio_name}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {(portfolio.holdings || []).length} funds
                </div>
              </div>
            </div>
          ))}
        </div>

        {portfolioList.length === 0 && (
          <div className="empty-state">
            <p style={{ color: 'var(--text-secondary)' }}>No portfolios available. Create some portfolios first.</p>
          </div>
        )}
      </div>

      {comparisonResult && (
        <>
          <div className="stats-grid" style={{ marginTop: 'var(--space-6)' }}>
            {comparisonResult.summary?.map((item, index) => (
              <div 
                key={item.portfolio_id} 
                className="stat-card"
                style={{ background: `linear-gradient(135deg, ${colors[index % colors.length]}, ${colors[index % colors.length]}dd)` }}
              >
                <div className="stat-card-title">{item.portfolio_name}</div>
                <div className="stat-card-value">{item.returns_percentage?.toFixed(2)}%</div>
                <div style={{ fontSize: '0.813rem', opacity: 0.9, marginTop: 'var(--space-2)' }}>
                  Returns: {item.total_returns >= 0 ? '+' : ''}₹{item.total_returns?.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop: 'var(--space-6)' }}>
            <div className="card-header">
              <h2 className="card-title">Performance Comparison</h2>
            </div>
            <div className="chart-container" style={{ height: '450px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 11, fill: '#6b7280' }}
                    tickLine={{ stroke: '#e5e7eb' }}
                  />
                  <YAxis 
                    tick={{ fontSize: 11, fill: '#6b7280' }}
                    tickLine={{ stroke: '#e5e7eb' }}
                    tickFormatter={(value) => `₹${(value/1000).toFixed(0)}K`}
                  />
                  <Tooltip 
                    formatter={(value) => [`₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 'Value']}
                    contentStyle={{ 
                      background: 'white', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      fontSize: '0.813rem'
                    }}
                  />
                  <Legend 
                    wrapperStyle={{ 
                      paddingTop: 'var(--space-4)',
                      fontSize: '0.813rem'
                    }} 
                  />
                  {selectedPortfolioIds.map((id, index) => {
                    const portfolio = portfolioList.find(p => p.portfolio_id === id);
                    return (
                      <Line
                        key={id}
                        type="monotone"
                        dataKey={id.toString()}
                        name={portfolio?.portfolio_name || `Portfolio ${id}`}
                        stroke={colors[index % colors.length]}
                        strokeWidth={2.5}
                        dot={false}
                      />
                    );
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default Compare;
