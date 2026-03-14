import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useUIStore } from '../store';

function PortfolioBuilder() {
  const navigate = useNavigate();
  const { addToast } = useUIStore();

  // State
  const [portfolioName, setPortfolioName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [selectedFunds, setSelectedFunds] = React.useState([]);
  const [selectedFundIndex, setSelectedFundIndex] = React.useState(0);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [searchResults, setSearchResults] = React.useState([]);
  const [searching, setSearching] = React.useState(false);
  const [mode, setMode] = React.useState('simple'); // 'simple' or 'detailed'
  
  // Global investment settings (for simple mode)
  const [globalInvestmentType, setGlobalInvestmentType] = React.useState('LUMPSUM');
  const [globalAmount, setGlobalAmount] = React.useState(100000);
  const [globalDuration, setGlobalDuration] = React.useState(12);
  const [globalFrequency, setGlobalFrequency] = React.useState('MONTHLY');
  
  // Filters
  const [selectedCategories, setSelectedCategories] = React.useState([]);
  const [selectedAMCs, setSelectedAMCs] = React.useState([]);
  const [categories, setCategories] = React.useState([]);
  const [amcs, setAmcs] = React.useState([]);
  const [allFunds, setAllFunds] = React.useState([]);
  const [filtersLoading, setFiltersLoading] = React.useState(true);

  // Load categories, AMCs, and funds
  React.useEffect(() => {
    loadFilters();
  }, []);

  const loadFilters = async () => {
    try {
      const [catRes, amcRes, fundsRes] = await Promise.all([
        fetch('/api/funds/categories').then(r => r.json()),
        fetch('/api/funds/amcs').then(r => r.json()),
        fetch('/api/funds').then(r => r.json())
      ]);
      setCategories(catRes.categories || []);
      setAmcs(amcRes.amcs || []);
      setAllFunds(fundsRes.funds || []);
      setFiltersLoading(false);
    } catch (error) {
      console.error('Failed to load filters:', error);
      setFiltersLoading(false);
    }
  };

  // Search funds
  React.useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length < 2 && selectedCategories.length === 0 && selectedAMCs.length === 0) {
        setSearchResults([]);
        return;
      }

      setSearching(true);
      try {
        const params = new URLSearchParams({ q: searchQuery });
        selectedCategories.forEach(cat => params.append('category', cat));
        selectedAMCs.forEach(amc => params.append('amc', amc));
        
        const res = await fetch(`/api/funds/search/filtered?${params}`);
        const data = await res.json();
        setSearchResults(data.funds || []);
      } catch (error) {
        console.error('Search failed:', error);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedCategories, selectedAMCs]);

  // Calculate total allocation
  const totalAllocation = selectedFunds.reduce((acc, f) => acc + (f.allocation || 0), 0);
  const isValidAllocation = Math.abs(totalAllocation - 100) < 0.01;

  // Add fund to portfolio with auto-allocation
  const addFund = (fund) => {
    if (selectedFunds.find(f => f.isin === fund.isin)) {
      addToast('Fund already added to portfolio', 'error');
      return;
    }

    const newSelectedFund = {
      isin: fund.isin,
      fund: fund,
      allocation: 0, // Will be auto-adjusted
      investmentType: globalInvestmentType,
      amount: globalInvestmentType === 'LUMPSUM' ? globalAmount / (selectedFunds.length + 1) : globalAmount,
      duration: globalDuration,
      frequency: globalFrequency
    };

    // Auto-adjust allocations for all funds
    const newFunds = [...selectedFunds, newSelectedFund];
    const equalAllocation = 100 / newFunds.length;
    newFunds.forEach(f => {
      f.allocation = equalAllocation;
    });

    setSelectedFunds(newFunds);
    setSelectedFundIndex(selectedFunds.length);
    setSearchQuery('');
    setSearchResults([]);
  };

  // Remove fund from portfolio with auto-allocation
  const removeFund = (index) => {
    const newFunds = selectedFunds.filter((_, i) => i !== index);
    
    // Auto-adjust allocations for remaining funds
    if (newFunds.length > 0) {
      const equalAllocation = 100 / newFunds.length;
      newFunds.forEach(f => {
        f.allocation = equalAllocation;
      });
    }
    
    setSelectedFunds(newFunds);
    if (selectedFundIndex >= index && selectedFundIndex > 0) {
      setSelectedFundIndex(selectedFundIndex - 1);
    } else if (selectedFundIndex >= newFunds.length) {
      setSelectedFundIndex(Math.max(0, newFunds.length - 1));
    }
  };

  // Update selected fund
  const updateSelectedFund = (updates) => {
    const newFunds = [...selectedFunds];
    newFunds[selectedFundIndex] = { ...newFunds[selectedFundIndex], ...updates };
    setSelectedFunds(newFunds);
  };

  // Update allocation - ONLY adjust this fund, don't touch others
  const updateAllocation = (index, allocation) => {
    const newFunds = [...selectedFunds];
    newFunds[index] = { ...newFunds[index], allocation: parseFloat(allocation) || 0 };
    setSelectedFunds(newFunds);
  };

  // Quick set equal allocation
  const setEqualAllocation = () => {
    if (selectedFunds.length === 0) return;
    const equalAllocation = 100 / selectedFunds.length;
    const newFunds = selectedFunds.map(f => ({ ...f, allocation: equalAllocation }));
    setSelectedFunds(newFunds);
  };

  // Save portfolio
  const savePortfolio = async () => {
    if (!portfolioName.trim()) {
      addToast('Please enter a portfolio name', 'error');
      return;
    }

    if (selectedFunds.length === 0) {
      addToast('Please add at least one fund', 'error');
      return;
    }

    if (!isValidAllocation) {
      addToast(`Total allocation must be 100% (currently ${totalAllocation.toFixed(1)}%)`, 'error');
      return;
    }

    try {
      const holdings = selectedFunds.map(f => ({
        isin: f.isin,
        allocation_percentage: f.allocation,
        investment_type: mode === 'simple' ? globalInvestmentType : f.investmentType,
        start_date: '2023-01-01',
        end_date: '2024-12-31',
        sip_amount: mode === 'simple' ? (globalInvestmentType === 'SIP' ? globalAmount : null) : (f.investmentType === 'SIP' ? f.amount : null),
        lumpsum_amount: mode === 'simple' ? (globalInvestmentType === 'LUMPSUM' ? globalAmount : null) : (f.investmentType === 'LUMPSUM' ? f.amount : null),
        sip_frequency: mode === 'simple' ? globalFrequency : f.frequency
      }));

      const portfolioData = {
        user_id: 1,
        portfolio_name: portfolioName,
        description: description,
        holdings
      };

      const res = await fetch('/api/portfolios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(portfolioData)
      });

      if (!res.ok) throw new Error('Failed to save portfolio');
      
      const data = await res.json();
      addToast('Portfolio saved successfully', 'success');
      
      navigate(`/portfolios/${data.portfolio.portfolio_id}`);
    } catch (error) {
      addToast('Failed to save portfolio: ' + error.message, 'error');
    }
  };

  // Save and backtest
  const saveAndBacktest = async () => {
    if (!isValidAllocation) {
      addToast(`Total allocation must be 100% (currently ${totalAllocation.toFixed(1)}%)`, 'error');
      return;
    }

    try {
      const holdings = selectedFunds.map(f => ({
        isin: f.isin,
        allocation_percentage: f.allocation,
        investment_type: mode === 'simple' ? globalInvestmentType : f.investmentType,
        start_date: '2023-01-01',
        end_date: '2024-12-31',
        sip_amount: mode === 'simple' ? (globalInvestmentType === 'SIP' ? globalAmount : null) : (f.investmentType === 'SIP' ? f.amount : null),
        lumpsum_amount: mode === 'simple' ? (globalInvestmentType === 'LUMPSUM' ? globalAmount : null) : (f.investmentType === 'LUMPSUM' ? f.amount : null),
        sip_frequency: mode === 'simple' ? globalFrequency : f.frequency
      }));

      const portfolioData = {
        user_id: 1,
        portfolio_name: portfolioName || 'Untitled Portfolio',
        description: description,
        holdings
      };

      const saveRes = await fetch('/api/portfolios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(portfolioData)
      });

      if (!saveRes.ok) throw new Error('Failed to save portfolio');
      
      const saveData = await saveRes.json();
      const portfolioId = saveData.portfolio.portfolio_id;

      const backtestRes = await fetch(`/api/portfolios/${portfolioId}/backtest`);
      if (!backtestRes.ok) throw new Error('Failed to run backtest');
      
      await backtestRes.json();
      addToast('Backtest completed successfully', 'success');
      
      navigate(`/portfolios/${portfolioId}`);
    } catch (error) {
      addToast('Failed to backtest: ' + error.message, 'error');
    }
  };

  // Toggle filters
  const toggleCategory = (category) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const toggleAMC = (amcName) => {
    setSelectedAMCs(prev => 
      prev.includes(amcName)
        ? prev.filter(a => a !== amcName)
        : [...prev, amcName]
    );
  };

  const currentFund = selectedFunds[selectedFundIndex];
  const displayFunds = searchResults.length > 0 ? searchResults : allFunds;

  return (
    <div className="main-content" style={{ padding: 0, maxWidth: '100%' }}>
      {/* Header */}
      <div style={{ 
        padding: 'var(--space-8) var(--space-8)', 
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)'
      }}>
        <button 
          className="btn btn-secondary btn-sm" 
          onClick={() => navigate('/portfolios')}
          style={{ marginBottom: 'var(--space-4)' }}
        >
          ← Back to Portfolios
        </button>
        <h1 className="page-title" style={{ marginBottom: 'var(--space-2)' }}>Create New Portfolio</h1>
        <p className="page-subtitle">Build and backtest your mutual fund portfolio</p>
      </div>

      {/* Main Content - Two Column Layout */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '450px 1fr',
        minHeight: 'calc(100vh - 200px)'
      }}>
        {/* LEFT PANEL - Sticky Portfolio Builder */}
        <div style={{ 
          position: 'sticky',
          top: 64,
          height: 'calc(100vh - 64px)',
          overflowY: 'auto',
          borderRight: '1px solid var(--border)',
          background: 'var(--surface)',
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {/* Portfolio Name */}
          <div className="form-group">
            <label className="form-label">Portfolio Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Aggressive Growth Portfolio"
              value={portfolioName}
              onChange={(e) => setPortfolioName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-input"
              placeholder="Describe your portfolio strategy..."
              rows="2"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Mode Toggle */}
          <div style={{ 
            display: 'flex', 
            gap: 'var(--space-2)',
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-2)',
            background: 'var(--gray-100)',
            borderRadius: 'var(--radius)'
          }}>
            <button
              className={`btn btn-sm ${mode === 'simple' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('simple')}
              style={{ flex: 1 }}
            >
              Simple Mode
            </button>
            <button
              className={`btn btn-sm ${mode === 'detailed' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setMode('detailed')}
              style={{ flex: 1 }}
            >
              Detailed Mode
            </button>
          </div>

          {/* Simple Mode - Global Settings */}
          {mode === 'simple' && (
            <div style={{ 
              padding: 'var(--space-4)', 
              background: 'var(--primary-50)', 
              borderRadius: 'var(--radius-md)', 
              marginBottom: 'var(--space-4)',
              border: '1px solid var(--primary-100)'
            }}>
              <h4 style={{ marginBottom: 'var(--space-3)', fontSize: '0.813rem', fontWeight: 600, color: 'var(--primary)' }}>
                GLOBAL INVESTMENT SETTINGS
              </h4>

              <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Investment Type</label>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button
                    className={`btn btn-sm ${globalInvestmentType === 'LUMPSUM' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setGlobalInvestmentType('LUMPSUM')}
                    style={{ flex: 1 }}
                  >
                    Lumpsum
                  </button>
                  <button
                    className={`btn btn-sm ${globalInvestmentType === 'SIP' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setGlobalInvestmentType('SIP')}
                    style={{ flex: 1 }}
                  >
                    SIP
                  </button>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>
                  {globalInvestmentType === 'LUMPSUM' ? 'Total Amount (₹)' : 'SIP Amount per month (₹)'}
                </label>
                <input
                  type="number"
                  className="form-input"
                  value={globalAmount}
                  onChange={(e) => setGlobalAmount(parseFloat(e.target.value) || 0)}
                  style={{ fontSize: '0.813rem' }}
                />
              </div>

              {globalInvestmentType === 'SIP' && (
                <div className="form-group" style={{ marginBottom: 'var(--space-3)' }}>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>Frequency</label>
                  <select
                    className="form-select"
                    value={globalFrequency}
                    onChange={(e) => setGlobalFrequency(e.target.value)}
                    style={{ fontSize: '0.813rem' }}
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="YEARLY">Yearly</option>
                  </select>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>Duration: {globalDuration} months</label>
                <input
                  type="range"
                  min="1"
                  max="120"
                  value={globalDuration}
                  onChange={(e) => setGlobalDuration(parseInt(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              {selectedFunds.length > 0 && (
                <div style={{ 
                  marginTop: 'var(--space-3)',
                  paddingTop: 'var(--space-3)',
                  borderTop: '1px dashed var(--primary-200)',
                  fontSize: '0.75rem',
                  color: 'var(--text-secondary)'
                }}>
                  Amount per fund (based on allocation):
                  {selectedFunds.map(f => (
                    <div key={f.isin} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'var(--space-1)' }}>
                      <span>{f.fund.fund_name?.substring(0, 25)}...</span>
                      <span>₹{((f.allocation / 100) * (globalInvestmentType === 'LUMPSUM' ? globalAmount : globalAmount * globalDuration)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Selected Funds List */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              marginBottom: 'var(--space-3)',
              paddingTop: 'var(--space-4)',
              borderTop: '1px solid var(--border)'
            }}>
              <label className="form-label" style={{ marginBottom: 0, fontWeight: 600 }}>
                {mode === 'simple' ? 'SELECTED FUNDS' : 'FUNDS & INVESTMENTS'}
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span style={{ 
                  fontSize: '0.813rem', 
                  fontWeight: 600,
                  color: totalAllocation === 100 ? 'var(--success)' : 'var(--danger)' 
                }}>
                  {totalAllocation.toFixed(1)}%
                </span>
                {selectedFunds.length > 0 && (
                  <button 
                    className="btn btn-sm btn-secondary"
                    onClick={setEqualAllocation}
                    title="Set equal allocation"
                  >
                    =
                  </button>
                )}
              </div>
            </div>

            {selectedFunds.length === 0 ? (
              <div style={{ 
                flex: 1,
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center', 
                justifyContent: 'center',
                textAlign: 'center',
                color: 'var(--text-muted)',
                background: 'var(--gray-50)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-8)'
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-3)' }}>📭</div>
                <div style={{ fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 'var(--space-1)' }}>No funds selected</div>
                <div style={{ fontSize: '0.813rem' }}>Search and add funds from the right panel</div>
              </div>
            ) : (
              <div style={{ 
                flex: 1,
                display: 'flex', 
                flexDirection: 'column', 
                gap: 'var(--space-2)',
                overflowY: 'auto',
                marginBottom: 'var(--space-4)'
              }}>
                {selectedFunds.map((item, index) => (
                  <div
                    key={item.isin}
                    onClick={() => setSelectedFundIndex(index)}
                    style={{
                      padding: index === selectedFundIndex ? 'var(--space-3)' : 'var(--space-3)',
                      background: index === selectedFundIndex ? 'var(--primary-50)' : 'var(--surface)',
                      border: `2px solid ${index === selectedFundIndex ? 'var(--primary)' : 'var(--border)'}`,
                      borderRadius: 'var(--radius)',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                      <div style={{ flex: 1, fontWeight: 500, fontSize: '0.813rem', color: 'var(--text-primary)' }}>
                        {item.fund.fund_name}
                      </div>
                      <button
                        className="btn btn-danger btn-sm btn-icon"
                        onClick={(e) => { e.stopPropagation(); removeFund(index); }}
                        style={{ width: '24px', height: '24px', fontSize: '0.688rem', flexShrink: 0 }}
                      >
                        ×
                      </button>
                    </div>
                    
                    {/* Allocation */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: mode === 'detailed' ? 'var(--space-2)' : 0 }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: '80px' }}>Allocation:</span>
                      <input
                        type="number"
                        className="allocation-input"
                        value={item.allocation?.toFixed(1) || 0}
                        onChange={(e) => updateAllocation(index, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        min="0"
                        max="100"
                        step="0.1"
                      />
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>%</span>
                    </div>

                    {/* Detailed Mode - Per Fund Settings */}
                    {mode === 'detailed' && index === selectedFundIndex && (
                      <div style={{ 
                        marginTop: 'var(--space-3)',
                        paddingTop: 'var(--space-3)',
                        borderTop: '1px dashed var(--border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--space-2)'
                      }}>
                        <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                          <button
                            className={`btn btn-xs ${item.investmentType === 'LUMPSUM' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={(e) => { e.stopPropagation(); updateSelectedFund({ investmentType: 'LUMPSUM' }); }}
                            style={{ flex: 1, fontSize: '0.688rem', padding: 'var(--space-1) var(--space-2)' }}
                          >
                            Lumpsum
                          </button>
                          <button
                            className={`btn btn-xs ${item.investmentType === 'SIP' ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={(e) => { e.stopPropagation(); updateSelectedFund({ investmentType: 'SIP' }); }}
                            style={{ flex: 1, fontSize: '0.688rem', padding: 'var(--space-1) var(--space-2)' }}
                          >
                            SIP
                          </button>
                        </div>
                        <input
                          type="number"
                          className="form-input"
                          placeholder={item.investmentType === 'LUMPSUM' ? 'Lumpsum amount' : 'SIP amount'}
                          value={item.amount}
                          onChange={(e) => updateSelectedFund({ amount: parseFloat(e.target.value) || 0 })}
                          onClick={(e) => e.stopPropagation()}
                          style={{ fontSize: '0.75rem', padding: 'var(--space-1) var(--space-2)' }}
                        />
                        {item.investmentType === 'SIP' && (
                          <select
                            className="form-select"
                            value={item.frequency}
                            onChange={(e) => updateSelectedFund({ frequency: e.target.value })}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: '0.75rem', padding: 'var(--space-1) var(--space-2)' }}
                          >
                            <option value="MONTHLY">Monthly</option>
                            <option value="QUARTERLY">Quarterly</option>
                            <option value="YEARLY">Yearly</option>
                          </select>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ 
            display: 'flex', 
            gap: 'var(--space-2)',
            paddingTop: 'var(--space-4)',
            borderTop: '1px solid var(--border)'
          }}>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/portfolios')}
              style={{ flex: 1 }}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={savePortfolio}
              disabled={!portfolioName.trim() || selectedFunds.length === 0 || !isValidAllocation}
              style={{ flex: 1.5 }}
            >
              Save
            </button>
            <button
              className="btn btn-success"
              onClick={saveAndBacktest}
              disabled={!portfolioName.trim() || selectedFunds.length === 0 || !isValidAllocation}
              style={{ flex: 1.5 }}
            >
              Save & Backtest
            </button>
          </div>

          {!isValidAllocation && selectedFunds.length > 0 && (
            <div style={{ 
              marginTop: 'var(--space-3)',
              padding: 'var(--space-3)', 
              background: 'var(--danger-bg)', 
              borderRadius: 'var(--radius)', 
              color: 'var(--danger)', 
              fontSize: '0.813rem', 
              textAlign: 'center',
              fontWeight: 500
            }}>
              ⚠️ Allocation must total 100% (currently {totalAllocation.toFixed(1)}%)
            </div>
          )}
        </div>

        {/* RIGHT PANEL - Fund Selection */}
        <div style={{ 
          padding: 'var(--space-6)',
          background: 'var(--background)',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 'calc(100vh - 64px)',
          overflow: 'hidden'
        }}>
          {/* Search Bar */}
          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Search by fund name, AMC, or ISIN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ fontSize: '0.938rem' }}
            />
          </div>

          {/* Filters */}
          <div style={{ 
            marginBottom: 'var(--space-4)',
            paddingBottom: 'var(--space-4)',
            borderBottom: '1px solid var(--border)'
          }}>
            <div style={{ marginBottom: 'var(--space-3)' }}>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: 'var(--space-2)', display: 'block' }}>
                CATEGORIES
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={`btn btn-sm ${selectedCategories.includes(cat) ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => toggleCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: 'var(--space-2)', display: 'block' }}>
                AMCS
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                {amcs.map((amc) => (
                  <button
                    key={amc.amc_name}
                    className={`btn btn-sm ${selectedAMCs.includes(amc.amc_name) ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => toggleAMC(amc.amc_name)}
                    title={amc.amc_name}
                    style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}
                  >
                    {amc.logo_url && (
                      <img 
                        src={amc.logo_url} 
                        alt={amc.amc_name} 
                        style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    )}
                    {amc.amc_name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Funds Table - Scrollable */}
          <div style={{ 
            flex: 1, 
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: 'var(--space-3)'
            }}>
              <h3 style={{ fontSize: '0.938rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {displayFunds.length} FUNDS AVAILABLE
              </h3>
              {(selectedCategories.length > 0 || selectedAMCs.length > 0 || searchQuery) && (
                <button 
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategories([]);
                    setSelectedAMCs([]);
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>

            {searching || filtersLoading ? (
              <div className="loading-container" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="spinner"></div>
              </div>
            ) : (
              <div style={{ 
                flex: 1, 
                overflow: 'auto',
                background: 'var(--surface)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)'
              }}>
                <table className="holdings-table">
                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>AMC</th>
                      <th>Fund Name</th>
                      <th style={{ width: '120px' }}>Category</th>
                      <th style={{ width: '80px' }}>Risk</th>
                      <th style={{ width: '100px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayFunds.map((fund) => (
                      <tr key={fund.isin}>
                        <td>
                          {fund.amc_logo_url && (
                            <img 
                              src={fund.amc_logo_url} 
                              alt={fund.amc} 
                              style={{ width: '28px', height: '28px', objectFit: 'contain' }}
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>
                            {fund.fund_name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{fund.isin}</div>
                        </td>
                        <td>
                          <span className={`badge badge-${fund.category?.toLowerCase().includes('equity') ? 'equity' : fund.category?.toLowerCase().includes('debt') ? 'debt' : 'hybrid'}`}>
                            {fund.category}
                          </span>
                        </td>
                        <td>
                          {fund.risk_level && (
                            <span className={`badge badge-${fund.risk_level.toLowerCase()}`}>
                              {fund.risk_level}
                            </span>
                          )}
                        </td>
                        <td>
                          <button
                            className={`btn btn-sm ${selectedFunds.find(f => f.isin === fund.isin) ? 'btn-success' : 'btn-primary'}`}
                            onClick={() => addFund(fund)}
                            disabled={!!selectedFunds.find(f => f.isin === fund.isin)}
                            style={{ width: '100%' }}
                          >
                            {selectedFunds.find(f => f.isin === fund.isin) ? '✓ Added' : '+ Add'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PortfolioBuilder;
