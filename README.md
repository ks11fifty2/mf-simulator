# Mutual Fund Backtester

A full-stack web application for backtesting mutual fund portfolios based on historical returns.

## Features

- **Portfolio Management**: Create and manage multiple portfolios with different mutual fund allocations
- **Investment Types**: Support for both SIP (Systematic Investment Plan) and Lumpsum investments
- **Custom Duration**: Set individual investment duration for each fund in a portfolio
- **Backtesting**: Calculate returns, XIRR, and portfolio growth over time
- **Comparison**: Compare multiple portfolios side-by-side with interactive charts
- **Modern UI**: Clean, responsive interface built with React and Recharts

## Tech Stack

### Backend
- **Go** with Gin framework for REST API
- **PostgreSQL** for data persistence
- **lib/pq** PostgreSQL driver

### Frontend
- **React 18** with Vite
- **Recharts** for data visualization
- **Zustand** for state management
- **React Router** for navigation

## Project Structure

```
WhatIf_MF_Backtester/
├── backend/
│   ├── config/          # Configuration management
│   ├── database/        # Database connection
│   ├── handler/         # HTTP request handlers
│   ├── models/          # Data models
│   ├── repository/      # Database operations
│   ├── service/         # Business logic
│   ├── main.go          # Application entry point
│   └── go.mod           # Go module definition
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable React components
│   │   ├── pages/       # Page components
│   │   ├── store/       # State management
│   │   ├── App.jsx      # Main app component
│   │   ├── App.css      # Global styles
│   │   └── main.jsx     # Entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── .env                 # Environment variables
```

## Database Schema

The application uses the following tables:

- **users**: User accounts
- **mutual_funds**: Fund master data (ISIN as primary key)
- **nav_history**: Historical NAV data
- **portfolios**: User portfolios
- **portfolio_holdings**: Individual fund holdings in portfolios
- **portfolio_snapshots**: Performance snapshots for quick retrieval

## Setup Instructions

### Prerequisites

- Go 1.21+
- Node.js 18+
- PostgreSQL 12+

### 1. Database Setup

```sql
-- Create database
CREATE DATABASE mf_backtester;

-- Create tables (run the SQL migration script)
\i database_schema.sql
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
go mod tidy

# Configure environment variables
# Edit .env file with your database credentials

# Run the server
go run main.go
```

The API will be available at `http://localhost:8080`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at `http://localhost:3000`

## API Endpoints

### Funds
- `GET /api/funds` - Get all funds
- `GET /api/funds/search?q=query` - Search funds
- `GET /api/funds/:isin` - Get fund by ISIN
- `GET /api/funds/:isin/nav` - Get latest NAV
- `GET /api/funds/:isin/nav/history?start_date=&end_date=` - Get NAV history
- `POST /api/funds` - Create/update fund
- `POST /api/funds/:isin/nav/bulk` - Bulk insert NAV data

### Portfolios
- `GET /api/portfolios/user/:user_id` - Get user's portfolios
- `GET /api/portfolios/:id` - Get portfolio details
- `POST /api/portfolios` - Create portfolio
- `PUT /api/portfolios/:id` - Update portfolio
- `DELETE /api/portfolios/:id` - Delete portfolio
- `POST /api/portfolios/:id/holdings` - Add holding
- `PUT /api/portfolios/:id/holdings/:isin` - Update holding
- `DELETE /api/portfolios/:id/holdings/:isin` - Remove holding
- `GET /api/portfolios/:id/backtest` - Run backtest

### Comparison
- `POST /api/comparison` - Compare portfolios

## Usage Guide

### Creating a Portfolio

1. Navigate to **Portfolios** page
2. Click **Create Portfolio**
3. Enter portfolio name and description
4. Search and add mutual funds
5. Set allocation percentage, investment type (SIP/Lumpsum), and duration
6. Ensure total allocation equals 100%
7. Click **Create Portfolio**

### Running a Backtest

1. Open a portfolio from the **Portfolios** page
2. Click **Run Backtest**
3. View:
   - Total invested amount
   - Current value
   - Returns (absolute and percentage)
   - XIRR
   - Portfolio growth chart
   - Individual fund performance

### Comparing Portfolios

1. Navigate to **Compare** page
2. Select 2 or more portfolios
3. Click **Compare**
4. View:
   - Side-by-side performance chart
   - Returns comparison
   - CAGR, Max Drawdown, and Volatility metrics

## Sample Data

To populate the database with sample mutual fund data:

```sql
-- Insert sample funds
INSERT INTO mutual_funds (isin, fund_name, amc, category) VALUES
('INF090I01234', 'HDFC Equity Fund - Direct Plan - Growth', 'HDFC Mutual Fund', 'Equity'),
('INF179K01234', 'SBI Bluechip Fund - Direct Plan - Growth', 'SBI Mutual Fund', 'Equity'),
('INF846K01234', 'Axis Midcap Fund - Direct Plan - Growth', 'Axis Mutual Fund', 'Equity');

-- Insert sample NAV data (you would typically import historical data)
INSERT INTO nav_history (isin, date, nav) VALUES
('INF090I01234', '2023-01-01', 100.50),
('INF090I01234', '2023-01-02', 101.25);
```

## Development

### Backend Development

```bash
cd backend
go run main.go          # Run with hot reload (install air for hot reload)
go build                # Build for production
go test ./...           # Run tests
```

### Frontend Development

```bash
cd frontend
npm run dev             # Development server with hot reload
npm run build           # Production build
npm run preview         # Preview production build
```

## License

MIT License

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
