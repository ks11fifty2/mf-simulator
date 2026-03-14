import { create } from 'zustand';

const API_BASE_URL = '/api';

// API helper
const api = {
  async get(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`);
    if (!response.ok) throw new Error('API request failed');
    return response.json();
  },
  async post(endpoint, data) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('API request failed');
    return response.json();
  },
  async put(endpoint, data) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('API request failed');
    return response.json();
  },
  async delete(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('API request failed');
    return response.json();
  },
};

// Funds Store
export const useFundsStore = create((set) => ({
  funds: [],
  loading: false,
  error: null,

  fetchFunds: async () => {
    set({ loading: true });
    try {
      const data = await api.get('/funds');
      set({ funds: data.funds, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },

  searchFunds: async (query) => {
    if (!query) return [];
    const data = await api.get(`/funds/search?q=${encodeURIComponent(query)}`);
    return data.funds;
  },
}));

// Portfolios Store
export const usePortfoliosStore = create((set) => ({
  portfolios: [],
  selectedPortfolio: null,
  loading: false,
  error: null,

  fetchPortfolios: async (userId) => {
    set({ loading: true });
    try {
      const data = await api.get(`/portfolios/user/${userId}`);
      set({ portfolios: data.portfolios, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },

  fetchPortfolio: async (id) => {
    set({ loading: true });
    try {
      const data = await api.get(`/portfolios/${id}`);
      set({ selectedPortfolio: data.portfolio, loading: false });
      return data.portfolio;
    } catch (error) {
      set({ error: error.message, loading: false });
      return null;
    }
  },

  createPortfolio: async (portfolioData) => {
    const data = await api.post('/portfolios', portfolioData);
    set((state) => ({
      portfolios: [data.portfolio, ...state.portfolios],
    }));
    return data.portfolio;
  },

  updatePortfolio: async (id, portfolioData) => {
    const data = await api.put(`/portfolios/${id}`, portfolioData);
    set((state) => ({
      portfolios: state.portfolios.map((p) =>
        p.portfolio_id === id ? data.portfolio : p
      ),
      selectedPortfolio: state.selectedPortfolio?.portfolio_id === id ? data.portfolio : state.selectedPortfolio,
    }));
    return data.portfolio;
  },

  deletePortfolio: async (id) => {
    await api.delete(`/portfolios/${id}`);
    set((state) => ({
      portfolios: state.portfolios.filter((p) => p.portfolio_id !== id),
    }));
  },

  addHolding: async (portfolioId, holdingData) => {
    const data = await api.post(`/portfolios/${portfolioId}/holdings`, holdingData);
    set((state) => ({
      portfolios: state.portfolios.map((p) =>
        p.portfolio_id === portfolioId ? data.portfolio : p
      ),
      selectedPortfolio: state.selectedPortfolio?.portfolio_id === portfolioId ? data.portfolio : state.selectedPortfolio,
    }));
    return data.portfolio;
  },

  updateHolding: async (portfolioId, isin, holdingData) => {
    const data = await api.put(`/portfolios/${portfolioId}/holdings/${isin}`, holdingData);
    set((state) => ({
      portfolios: state.portfolios.map((p) =>
        p.portfolio_id === portfolioId ? data.portfolio : p
      ),
      selectedPortfolio: state.selectedPortfolio?.portfolio_id === portfolioId ? data.portfolio : state.selectedPortfolio,
    }));
    return data.portfolio;
  },

  deleteHolding: async (portfolioId, isin) => {
    const data = await api.delete(`/portfolios/${portfolioId}/holdings/${isin}`);
    set((state) => ({
      portfolios: state.portfolios.map((p) =>
        p.portfolio_id === portfolioId ? data.portfolio : p
      ),
      selectedPortfolio: state.selectedPortfolio?.portfolio_id === portfolioId ? data.portfolio : state.selectedPortfolio,
    }));
    return data.portfolio;
  },

  backtestPortfolio: async (id) => {
    const data = await api.get(`/portfolios/${id}/backtest`);
    return data.backtest;
  },

  setSelectedPortfolio: (portfolio) => set({ selectedPortfolio: portfolio }),
}));

// Comparison Store
export const useComparisonStore = create((set) => ({
  selectedPortfolioIds: [],
  comparisonResult: null,
  loading: false,

  togglePortfolioSelection: (id) => {
    set((state) => ({
      selectedPortfolioIds: state.selectedPortfolioIds.includes(id)
        ? state.selectedPortfolioIds.filter((pid) => pid !== id)
        : [...state.selectedPortfolioIds, id],
    }));
  },

  clearSelection: () => set({ selectedPortfolioIds: [] }),

  comparePortfolios: async () => {
    set({ loading: true });
    try {
      const data = await api.post('/comparison', {
        portfolio_ids: useComparisonStore.getState().selectedPortfolioIds,
      });
      set({ comparisonResult: data.comparison, loading: false });
      return data.comparison;
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  clearResult: () => set({ comparisonResult: null }),
}));

// UI Store
export const useUIStore = create((set) => ({
  toasts: [],
  isModalOpen: false,
  modalType: null,

  addToast: (message, type = 'success') => {
    const id = Date.now();
    set((state) => ({
      toasts: [...state.toasts, { id, message, type }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, 3000);
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  openModal: (type) => set({ isModalOpen: true, modalType: type }),
  closeModal: () => set({ isModalOpen: false, modalType: null }),
}));

export { api };
