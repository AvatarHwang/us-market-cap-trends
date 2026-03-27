const { useState, useEffect, useMemo } = React;

// Recharts components from window
const { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } = window;

// --- Data Layer ---
const STOCKS = [
  { symbol: 'MSFT', name: 'Microsoft Corp.', color: '#00A4EF', startCap: 1900, startRev: 211, startInc: 72 },
  { symbol: 'AAPL', name: 'Apple Inc.', color: '#A2AAAD', startCap: 2200, startRev: 383, startInc: 97 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', color: '#76B900', startCap: 400, startRev: 26, startInc: 4 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', color: '#4285F4', startCap: 1200, startRev: 282, startInc: 59 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', color: '#FF9900', startCap: 1000, startRev: 513, startInc: -2 },
  { symbol: 'META', name: 'Meta Platforms', color: '#0668E1', startCap: 350, startRev: 116, startInc: 23 },
  { symbol: 'BRK.B', name: 'Berkshire Hathaway', color: '#8b5cf6', startCap: 650, startRev: 302, startInc: 96 }, 
  { symbol: 'LLY', name: 'Eli Lilly', color: '#D52B1E', startCap: 350, startRev: 28, startInc: 6 },
  { symbol: 'TSLA', name: 'Tesla Inc.', color: '#E31937', startCap: 500, startRev: 81, startInc: 12 },
  { symbol: 'AVGO', name: 'Broadcom Inc.', color: '#CC092F', startCap: 250, startRev: 33, startInc: 11 },
];

const METRICS = {
  marketCap: { id: 'marketCap', label: 'Market Cap', suffix: '', isTrillion: true },
  revenue: { id: 'revenue', label: 'Revenue (TTM)', suffix: '_revenue', isTrillion: false },
  income: { id: 'income', label: 'Net Income (TTM)', suffix: '_income', isTrillion: false }
};

function generateMockData() {
  const data = [];
  const noOfMonths = 39; // Jan 2023 to Mar 2026
  
  let currentMetrics = {};
  STOCKS.forEach(s => {
    currentMetrics[s.symbol] = {
      cap: s.startCap,
      rev: s.startRev,
      inc: s.startInc
    };
  });
  
  for (let i = 0; i < noOfMonths; i++) {
    const year = 2023 + Math.floor(i / 12);
    const month = (i % 12) + 1;
    const dateStr = `${year}-${month.toString().padStart(2, '0')}`;
    
    let monthData = { 
        date: dateStr, 
        displayDate: `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][month-1]} '${year.toString().slice(2)}` 
    };
    
    STOCKS.forEach(stock => {
      // Base growth trajectories
      let capGrowth = 1.015 + (Math.random() * 0.05 - 0.025);
      let revGrowth = 1.008 + (Math.random() * 0.02 - 0.008);
      let incGrowth = 1.01 + (Math.random() * 0.04 - 0.015);
      
      // Stock specific behaviors
      if (stock.symbol === 'NVDA') { 
        capGrowth = 1.06 + (Math.random() * 0.08 - 0.03); 
        revGrowth = 1.05 + (Math.random() * 0.04 - 0.01); 
        incGrowth = 1.08 + (Math.random() * 0.06 - 0.01); 
      }
      if (stock.symbol === 'META' && year === 2023) { capGrowth = 1.08 + (Math.random() * 0.06 - 0.02); incGrowth = 1.1 + (Math.random() * 0.05 - 0.01); }
      if (stock.symbol === 'AMZN' && year === 2023) { incGrowth = 1.15 + (Math.random() * 0.1); }
      if (stock.symbol === 'TSLA') capGrowth = 1.00 + (Math.random() * 0.15 - 0.075);
      
      // Accumulate
      currentMetrics[stock.symbol].cap *= capGrowth;
      currentMetrics[stock.symbol].rev *= revGrowth;
      if (currentMetrics[stock.symbol].inc < 0) currentMetrics[stock.symbol].inc += 1.5;
      else currentMetrics[stock.symbol].inc *= incGrowth;

      // Assign to data keys
      monthData[stock.symbol] = Math.max(10, Math.round(currentMetrics[stock.symbol].cap));
      monthData[`${stock.symbol}_revenue`] = Math.max(1, Math.round(currentMetrics[stock.symbol].rev));
      monthData[`${stock.symbol}_income`] = Math.round(currentMetrics[stock.symbol].inc);
      monthData[`${stock.symbol}_income_scaled`] = Math.round(currentMetrics[stock.symbol].inc * 16);
    });
    
    data.push(monthData);
  }
  return data;
}

const chartData = generateMockData();

// Value formatters
const formatValue = (val, metricId) => {
  if (METRICS[metricId].isTrillion) {
    return `$${(val/1000).toFixed(2)}T`;
  }
  return `$${val}B`;
};

// Custom Tooltip Component
const CustomTooltip = ({ active, payload, label, selectedMetric }) => {
  if (active && payload && payload.length) {
    // Sort payload by value descending
    const sortedPayload = [...payload].sort((a, b) => b.value - a.value);
    
    return (
      <div className="custom-tooltip">
        <div className="custom-tooltip-label">{label}</div>
        {sortedPayload.map((entry, index) => {
          // Identify if this payload entry is the dynamic hovered net income (scaled x16)
          // Display the real raw value instead of the 16x multiplied value
          const isNetIncomeHover = entry.name.includes('(Net Income x16)');
          let rawVal = entry.value;
          
          if (isNetIncomeHover && entry.payload) {
             const rawKey = entry.dataKey.replace('_scaled', '');
             rawVal = entry.payload[rawKey];
          }
          
          const valStr = isNetIncomeHover ? `$${rawVal}B` : formatValue(rawVal, selectedMetric);
          
          return (
            <div key={`item-${index}`} className="custom-tooltip-item" style={{ color: entry.stroke }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span className="tooltip-dot" style={{ backgroundColor: entry.stroke }}></span>
                  <span>{entry.name}</span>
              </div>
              <span style={{ fontWeight: 600 }}>{valStr}</span>
            </div>
          );
        })}
      </div>
    );
  }
  return null;
};

// --- Main Components ---

const App = () => {
  const [selectedStocks, setSelectedStocks] = useState(STOCKS.slice(0, 5).map(s => s.symbol));
  const [selectedMetric, setSelectedMetric] = useState('marketCap');
  const [hoveredStock, setHoveredStock] = useState(null);

  useEffect(() => {
    // Initialize Lucide icons
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }, [selectedStocks, selectedMetric, hoveredStock]);

  const toggleStock = (symbol) => {
    setSelectedStocks(prev => {
      if (prev.includes(symbol)) {
        if (prev.length === 1) return prev; // Prevent deselecting all
        return prev.filter(s => s !== symbol);
      } else {
        return [...prev, symbol];
      }
    });
  };

  // Sort based on current metric value in the latest timestamp
  const latestData = chartData[chartData.length - 1];
  const sortedStocks = useMemo(() => {
    const suffix = METRICS[selectedMetric].suffix;
    return [...STOCKS].sort((a, b) => latestData[b.symbol + suffix] - latestData[a.symbol + suffix]);
  }, [latestData, selectedMetric]);

  const handleDownload = () => {
    if (window.convertDataToCSV) {
      const csvStr = window.convertDataToCSV(chartData, METRICS, selectedMetric);
      const blob = new Blob([csvStr], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `market_data_${selectedMetric}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="app-container">
      <header>
        <div>
          <h1>Top 10 US Stocks</h1>
          <p className="subtitle">Historical Financial Trends • Jan 2023 - Mar 2026</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
             <button style={{
                 background: 'rgba(16, 185, 129, 0.2)',
                 border: '1px solid rgba(16, 185, 129, 0.5)',
                 color: '#fff',
                 padding: '8px 16px',
                 borderRadius: '8px',
                 cursor: 'pointer',
                 fontWeight: 500,
                 transition: 'all 0.2s',
                 display: 'flex',
                 alignItems: 'center',
                 gap: '6px'
             }} onClick={handleDownload}>
                 <i data-lucide="download" style={{ width: '16px', height: '16px' }}></i> Export CSV
             </button>
             <button style={{
                 background: 'rgba(59, 130, 246, 0.2)',
                 border: '1px solid rgba(59, 130, 246, 0.5)',
                 color: '#fff',
                 padding: '8px 16px',
                 borderRadius: '8px',
                 cursor: 'pointer',
                 fontWeight: 500,
                 transition: 'all 0.2s',
             }} onClick={() => setSelectedStocks(STOCKS.map(s => s.symbol))}>
                 Show All
             </button>
             <button style={{
                 background: 'rgba(255, 255, 255, 0.1)',
                 border: '1px solid rgba(255, 255, 255, 0.2)',
                 color: '#fff',
                 padding: '8px 16px',
                 borderRadius: '8px',
                 cursor: 'pointer',
                 fontWeight: 500,
                 transition: 'all 0.2s',
             }} onClick={() => setSelectedStocks(STOCKS.slice(0, 3).map(s => s.symbol))}>
                 Top 3 Only
             </button>
        </div>
      </header>

      <div className="dashboard-grid">
        <div className="glass-panel">
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <div className="panel-header" style={{ marginBottom: 0 }}>
              <i data-lucide="trending-up" style={{ color: 'var(--accent-blue)' }}></i>
              {METRICS[selectedMetric].label} Trend
            </div>
            
            <div className="metric-tabs">
              {Object.values(METRICS).map(metric => (
                <button 
                  key={metric.id}
                  className={`metric-tab ${selectedMetric === metric.id ? 'active' : ''}`}
                  onClick={() => setSelectedMetric(metric.id)}
                >
                  {metric.label}
                </button>
              ))}
            </div>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
              >
                <defs>
                  {STOCKS.map(stock => (
                    <linearGradient key={`grad-${stock.symbol}`} id={`color${stock.symbol}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={stock.color} stopOpacity={0.8}/>
                      <stop offset="95%" stopColor={stock.color} stopOpacity={0}/>
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis 
                  dataKey="displayDate" 
                  stroke="#8b949e" 
                  tick={{fill: '#8b949e', fontSize: 12}}
                  tickLine={false}
                  axisLine={{stroke: 'rgba(255,255,255,0.1)'}}
                  minTickGap={30}
                />
                <YAxis 
                  yAxisId="left"
                  stroke="#8b949e" 
                  tick={{fill: '#8b949e', fontSize: 12}}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => METRICS[selectedMetric].isTrillion ? `$${(val/1000).toFixed(1)}T` : `$${val}B`}
                  domain={[
                    dataMin => dataMin < 0 ? dataMin - 10 : Math.max(0, dataMin - (dataMin * 0.1)), 
                    dataMax => dataMax + (dataMax * 0.1)
                  ]}
                />

                <Tooltip content={<CustomTooltip selectedMetric={selectedMetric} />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2, strokeDasharray: '4 4' }} />
                
                {/* Primary Data Lines */}
                {STOCKS.map(stock => {
                  if (!selectedStocks.includes(stock.symbol)) return null;
                  const dataKey = stock.symbol + METRICS[selectedMetric].suffix;
                  return (
                    <Line
                      yAxisId="left"
                      key={stock.symbol}
                      type="monotone"
                      dataKey={dataKey}
                      name={stock.symbol}
                      stroke={stock.color}
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6, strokeWidth: 0, fill: stock.color, boxShadow: `0 0 10px ${stock.color}` }}
                      animationDuration={1500}
                      animationEasing="ease-out"
                    />
                  );
                })}

                {/* Hover Net Income Line scaled 16x mapped to main YAxis */}
                {hoveredStock && (
                  <Line
                    yAxisId="left"
                    key={`${hoveredStock}_hover_income_scaled`}
                    type="monotone"
                    dataKey={`${hoveredStock}_income_scaled`}
                    name={`${hoveredStock} (Net Income x16)`}
                    stroke={STOCKS.find(s => s.symbol === hoveredStock)?.color}
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0, fill: STOCKS.find(s => s.symbol === hoveredStock)?.color }}
                    animationDuration={300}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel">
          <div className="panel-header">
            <i data-lucide="bar-chart-2" style={{ color: 'var(--accent-purple)' }}></i>
            Current Rankings
          </div>
          <div className="stock-list">
            {sortedStocks.map(stock => {
              const isActive = selectedStocks.includes(stock.symbol);
              const dataKey = stock.symbol + METRICS[selectedMetric].suffix;
              const currentVal = latestData[dataKey];
              
              return (
                <div 
                  key={stock.symbol} 
                  className={`stock-item ${isActive ? 'active' : ''}`}
                  onClick={() => toggleStock(stock.symbol)}
                  onMouseEnter={() => setHoveredStock(stock.symbol)}
                  onMouseLeave={() => setHoveredStock(null)}
                  style={{ '--item-color': stock.color }}
                >
                  <div className="stock-info">
                    <div className="stock-color-dot" style={{ color: stock.color, backgroundColor: isActive ? stock.color : 'transparent', border: `2px solid ${stock.color}` }}></div>
                    <div>
                      <div className="stock-symbol" style={{ color: isActive ? '#fff' : '#8b949e' }}>{stock.symbol}</div>
                      <div className="stock-name">{stock.name}</div>
                    </div>
                  </div>
                  <div className="stock-cap" style={{ color: isActive ? '#fff' : '#8b949e' }}>
                    {formatValue(currentVal, selectedMetric)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
