import React from 'react';
import { useFundsStore } from '../store';

function Funds() {
  const { funds, fetchFunds, searchFunds, loading } = useFundsStore();
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchResults, setSearchResults] = React.useState([]);
  const [isSearching, setIsSearching] = React.useState(false);

  React.useEffect(() => {
    fetchFunds();
  }, []);

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const results = await searchFunds(query);
      setSearchResults(results || []);
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const fundList = funds || [];

  return (
    <div className="main-content">
      <div className="page-header">
        <h1 className="page-title">Mutual Funds</h1>
        <p className="page-subtitle">Browse and search available mutual funds</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Search Funds</h2>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <input
            type="text"
            className="form-input"
            placeholder="Search by fund name, AMC, or ISIN..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>

        {isSearching && (
          <div className="loading-container" style={{ padding: 'var(--space-8)' }}>
            <div className="spinner"></div>
          </div>
        )}

        {searchResults.length > 0 && (
          <div style={{ marginTop: 'var(--space-4)' }}>
            <table className="holdings-table">
              <thead>
                <tr>
                  <th>Fund Name</th>
                  <th>ISIN</th>
                  <th>AMC</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map((fund) => (
                  <tr key={fund.isin}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{fund.fund_name}</td>
                    <td><span className="badge badge-sip">{fund.isin}</span></td>
                    <td>{fund.amc || 'N/A'}</td>
                    <td>{fund.category || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {searchQuery && searchResults.length === 0 && !isSearching && (
          <div className="empty-state" style={{ padding: 'var(--space-8)' }}>
            <p style={{ color: 'var(--text-secondary)' }}>No funds found matching "{searchQuery}"</p>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card-header">
          <h2 className="card-title">All Funds</h2>
          <span className="badge badge-lumpsum">{fundList.length} funds</span>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="spinner"></div>
          </div>
        ) : fundList.length === 0 ? (
          <div className="empty-state">
            <p style={{ color: 'var(--text-secondary)' }}>No funds available. Add funds using the API.</p>
          </div>
        ) : (
          <div style={{ maxHeight: '600px', overflow: 'auto' }}>
            <table className="holdings-table">
              <thead>
                <tr>
                  <th>Fund Name</th>
                  <th>ISIN</th>
                  <th>AMC</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {fundList.map((fund) => (
                  <tr key={fund.isin}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{fund.fund_name}</td>
                    <td><span className="badge badge-sip">{fund.isin}</span></td>
                    <td>{fund.amc || 'N/A'}</td>
                    <td>{fund.category || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Funds;
