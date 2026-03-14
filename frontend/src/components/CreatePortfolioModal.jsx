import React from 'react';
import { useUIStore } from '../store';
import { useFundsStore, usePortfoliosStore } from '../store';

function CreatePortfolioModal({ onClose, onSuccess }) {
  const [step, setStep] = React.useState(1);
  const [formData, setFormData] = React.useState({
    portfolio_name: '',
    description: '',
    holdings: [],
  });
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchResults, setSearchResults] = React.useState([]);
  const [selectedFund, setSelectedFund] = React.useState(null);
  const [holdingData, setHoldingData] = React.useState({
    isin: '',
    allocation_percentage: 10,
    investment_type: 'LUMPSUM',
    start_date: '',
    end_date: '',
    sip_amount: null,
    lumpsum_amount: null,
    sip_frequency: 'MONTHLY',
  });

  const { searchFunds } = useFundsStore();
  const { createPortfolio, addHolding } = usePortfoliosStore();
  const { addToast } = useUIStore();

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const results = await searchFunds(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    }
  };

  const selectFund = (fund) => {
    setSelectedFund(fund);
    setHoldingData((prev) => ({
      ...prev,
      isin: fund.isin,
    }));
    setSearchResults([]);
    setSearchQuery('');
  };

  const addHoldingToPortfolio = () => {
    if (!selectedFund) {
      addToast('Please select a fund', 'error');
      return;
    }

    if (holdingData.allocation_percentage <= 0 || holdingData.allocation_percentage > 100) {
      addToast('Allocation must be between 1 and 100', 'error');
      return;
    }

    if (!holdingData.start_date || !holdingData.end_date) {
      addToast('Please select start and end dates', 'error');
      return;
    }

    if (holdingData.investment_type === 'LUMPSUM' && !holdingData.lumpsum_amount) {
      addToast('Please enter lumpsum amount', 'error');
      return;
    }

    if (holdingData.investment_type === 'SIP' && !holdingData.sip_amount) {
      addToast('Please enter SIP amount', 'error');
      return;
    }

    setFormData((prev) => ({
      ...prev,
      holdings: [...prev.holdings, { ...holdingData, fund_name: selectedFund.fund_name }],
    }));

    setSelectedFund(null);
    setHoldingData({
      isin: '',
      allocation_percentage: 10,
      investment_type: 'LUMPSUM',
      start_date: '',
      end_date: '',
      sip_amount: null,
      lumpsum_amount: null,
      sip_frequency: 'MONTHLY',
    });
  };

  const removeHolding = (index) => {
    setFormData((prev) => ({
      ...prev,
      holdings: prev.holdings.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async () => {
    const totalAllocation = formData.holdings.reduce((acc, h) => acc + h.allocation_percentage, 0);
    if (totalAllocation !== 100) {
      addToast(`Total allocation must be 100% (currently ${totalAllocation}%)`, 'error');
      return;
    }

    try {
      const portfolioData = {
        user_id: 1,
        portfolio_name: formData.portfolio_name,
        description: formData.description,
        holdings: formData.holdings.map((h) => ({
          isin: h.isin,
          allocation_percentage: h.allocation_percentage,
          investment_type: h.investment_type,
          start_date: h.start_date,
          end_date: h.end_date,
          sip_amount: h.sip_amount,
          lumpsum_amount: h.lumpsum_amount,
          sip_frequency: h.sip_frequency,
        })),
      };

      await createPortfolio(portfolioData);
      onSuccess();
    } catch (error) {
      addToast('Failed to create portfolio: ' + error.message, 'error');
    }
  };

  const totalAllocation = formData.holdings.reduce((acc, h) => acc + h.allocation_percentage, 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Create New Portfolio</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          {step === 1 && (
            <>
              <div className="form-group">
                <label className="form-label">Portfolio Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., Aggressive Growth Portfolio"
                  value={formData.portfolio_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, portfolio_name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  placeholder="Describe your portfolio strategy..."
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="form-group">
                <label className="form-label">Search Fund</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search by fund name, AMC, or ISIN..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
                {searchResults.length > 0 && (
                  <div style={{ 
                    position: 'relative', 
                    background: 'var(--white)', 
                    border: '2px solid var(--primary)', 
                    borderRadius: 'var(--radius-sm)',
                    marginTop: '0.5rem',
                    maxHeight: '200px',
                    overflowY: 'auto',
                    zIndex: 10,
                  }}>
                    {searchResults.map((fund) => (
                      <div
                        key={fund.isin}
                        style={{
                          padding: '0.75rem 1rem',
                          cursor: 'pointer',
                          borderBottom: '1px solid var(--light)',
                        }}
                        onClick={() => selectFund(fund)}
                      >
                        <div style={{ fontWeight: 500 }}>{fund.fund_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>
                          {fund.amc} • {fund.isin}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedFund && (
                <div style={{ padding: '1rem', background: 'var(--light)', borderRadius: 'var(--radius-sm)', marginBottom: '1rem' }}>
                  <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{selectedFund.fund_name}</div>
                  
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Allocation (%)</label>
                      <input
                        type="number"
                        className="form-input"
                        min="1"
                        max="100"
                        value={holdingData.allocation_percentage}
                        onChange={(e) => setHoldingData((prev) => ({ ...prev, allocation_percentage: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Investment Type</label>
                      <select
                        className="form-select"
                        value={holdingData.investment_type}
                        onChange={(e) => setHoldingData((prev) => ({ ...prev, investment_type: e.target.value }))}
                      >
                        <option value="LUMPSUM">Lumpsum</option>
                        <option value="SIP">SIP</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={holdingData.start_date}
                        onChange={(e) => setHoldingData((prev) => ({ ...prev, start_date: e.target.value }))}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">End Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={holdingData.end_date}
                        onChange={(e) => setHoldingData((prev) => ({ ...prev, end_date: e.target.value }))}
                      />
                    </div>
                  </div>

                  {holdingData.investment_type === 'LUMPSUM' ? (
                    <div className="form-group">
                      <label className="form-label">Lumpsum Amount (₹)</label>
                      <input
                        type="number"
                        className="form-input"
                        placeholder="Enter amount"
                        value={holdingData.lumpsum_amount || ''}
                        onChange={(e) => setHoldingData((prev) => ({ ...prev, lumpsum_amount: parseFloat(e.target.value) || null }))}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="form-group">
                        <label className="form-label">SIP Amount (₹)</label>
                        <input
                          type="number"
                          className="form-input"
                          placeholder="Enter monthly amount"
                          value={holdingData.sip_amount || ''}
                          onChange={(e) => setHoldingData((prev) => ({ ...prev, sip_amount: parseFloat(e.target.value) || null }))}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">SIP Frequency</label>
                        <select
                          className="form-select"
                          value={holdingData.sip_frequency}
                          onChange={(e) => setHoldingData((prev) => ({ ...prev, sip_frequency: e.target.value }))}
                        >
                          <option value="MONTHLY">Monthly</option>
                          <option value="QUARTERLY">Quarterly</option>
                          <option value="YEARLY">Yearly</option>
                        </select>
                      </div>
                    </>
                  )}

                  <button className="btn btn-success" onClick={addHoldingToPortfolio} style={{ width: '100%' }}>
                    + Add to Portfolio
                  </button>
                </div>
              )}

              {formData.holdings.length > 0 && (
                <div>
                  <h4 style={{ marginBottom: '0.5rem', fontSize: '0.938rem' }}>Holdings ({formData.holdings.length})</h4>
                  <div style={{ fontSize: '0.875rem', color: totalAllocation === 100 ? 'var(--secondary)' : 'var(--danger)', marginBottom: '0.5rem' }}>
                    Total Allocation: {totalAllocation}% {totalAllocation !== 100 && '(must be 100%)'}
                  </div>
                  {formData.holdings.map((holding, index) => (
                    <div
                      key={index}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.75rem',
                        background: 'var(--light)',
                        borderRadius: 'var(--radius-sm)',
                        marginBottom: '0.5rem',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 500 }}>{holding.fund_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>
                          {holding.allocation_percentage}% • {holding.investment_type} • 
                          {holding.investment_type === 'LUMPSUM' 
                            ? ` ₹${holding.lumpsum_amount}` 
                            : ` ₹${holding.sip_amount}/${holding.sip_frequency}`
                          }
                        </div>
                      </div>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => removeHolding(index)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          {step > 1 && (
            <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
              Back
            </button>
          )}
          {step === 1 && (
            <button className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          )}
          {step === 1 ? (
            <button
              className="btn btn-primary"
              onClick={() => setStep(2)}
              disabled={!formData.portfolio_name}
            >
              Next: Add Holdings
            </button>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => setStep(1)}>
                Back
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={formData.holdings.length === 0 || totalAllocation !== 100}
              >
                Create Portfolio
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CreatePortfolioModal;
