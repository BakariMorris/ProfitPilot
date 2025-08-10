import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  PieChart, 
  Activity,
  RefreshCw,
  DollarSign,
  Zap
} from 'lucide-react';
import { LineChart, Line, PieChart as RechartsPieChart, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { chainAbstraction } from '../services/chain-abstraction';
import { formatCurrency, formatBalance, formatPercentage, formatCompact } from '../utils/formatNumber';

const PortfolioDashboard = () => {
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [performanceData, setPerformanceData] = useState([]);

  useEffect(() => {
    loadPortfolio();
    const interval = setInterval(loadPortfolio, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadPortfolio = async () => {
    setLoading(true);
    try {
      const balances = await chainAbstraction.getPortfolioBalance();
      setPortfolio(balances);
      setLastUpdated(new Date());
      
      // Generate mock performance data
      generatePerformanceData();
    } catch (error) {
      console.error('Failed to load portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const generatePerformanceData = () => {
    const data = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      data.push({
        date: date.toLocaleDateString(),
        value: 1000 + Math.random() * 500 - 250,
        timestamp: date.getTime()
      });
    }
    setPerformanceData(data);
  };

  const calculateTotalValue = () => {
    if (!portfolio) return 0;
    
    let total = 0;
    Object.entries(portfolio).forEach(([chain, data]) => {
      if (data.balance && !data.error) {
        // Mock price conversion - in real app, would use price API
        const mockPrices = { NEAR: 2.5, ETH: 2000, SOL: 100, MATIC: 0.8 };
        const price = mockPrices[data.currency] || 1;
        total += parseFloat(data.balance) * price;
      }
    });
    
    return total;
  };

  const calculateDayChange = () => {
    if (performanceData.length < 2) return { amount: 0, percentage: 0, isPositive: true };
    
    const today = performanceData[performanceData.length - 1].value;
    const yesterday = performanceData[performanceData.length - 2].value;
    const change = today - yesterday;
    const percentage = (change / yesterday) * 100;
    
    return {
      amount: Math.abs(change),
      percentage: Math.abs(percentage),
      isPositive: change >= 0
    };
  };

  const getChainAllocation = () => {
    if (!portfolio) return [];
    
    const total = calculateTotalValue();
    const colors = ['#3B82F6', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444'];
    
    return Object.entries(portfolio)
      .filter(([_, data]) => data.balance && !data.error)
      .map(([chain, data], index) => {
        const mockPrices = { NEAR: 2.5, ETH: 2000, SOL: 100, MATIC: 0.8 };
        const price = mockPrices[data.currency] || 1;
        const value = parseFloat(data.balance) * price;
        
        return {
          name: chain.toUpperCase(),
          value: value,
          percentage: total > 0 ? (value / total) * 100 : 0,
          color: colors[index % colors.length],
          balance: data.balance,
          currency: data.currency
        };
      });
  };

  const dayChange = calculateDayChange();
  const totalValue = calculateTotalValue();
  const chainAllocation = getChainAllocation();

  if (loading && !portfolio) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-40 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 flex items-center">
            <PieChart className="w-5 h-5 mr-2" />
            Portfolio Overview
          </h2>
          <p className="text-sm text-gray-500">
            Last updated: {lastUpdated?.toLocaleTimeString() || 'Never'}
          </p>
        </div>
        <button
          onClick={loadPortfolio}
          disabled={loading}
          className="flex items-center space-x-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span className="text-sm">Refresh</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Total Value */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm">Total Portfolio Value</p>
              <p className="text-2xl font-bold">{formatCurrency(totalValue)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-blue-200" />
          </div>
        </motion.div>

        {/* Day Change */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className={`rounded-lg p-4 ${
            dayChange.isPositive ? 'bg-green-50 text-green-900' : 'bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm opacity-75">24h Change</p>
              <div className="flex items-center space-x-1">
                <p className="text-xl font-bold">
                  {dayChange.isPositive ? '+' : '-'}{formatCurrency(dayChange.amount)}
                </p>
                <span className="text-sm">
                  ({formatPercentage(dayChange.percentage, 1)})
                </span>
              </div>
            </div>
            {dayChange.isPositive ? 
              <TrendingUp className="w-8 h-8 opacity-75" /> : 
              <TrendingDown className="w-8 h-8 opacity-75" />
            }
          </div>
        </motion.div>

        {/* Active Chains */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-50 rounded-lg p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Active Chains</p>
              <p className="text-2xl font-bold text-gray-900">
                {portfolio ? Object.keys(portfolio).length : 0}
              </p>
            </div>
            <Zap className="w-8 h-8 text-gray-400" />
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Performance Chart */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Performance (7 days)
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={performanceData}>
              <XAxis dataKey="date" hide />
              <YAxis hide />
              <Tooltip 
                formatter={(value) => [formatCurrency(value), 'Portfolio Value']}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#3B82F6" 
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Chain Allocation */}
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <PieChart className="w-5 h-5 mr-2" />
            Chain Allocation
          </h3>
          <div className="flex items-center justify-between h-48">
            <ResponsiveContainer width="50%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={chainAllocation}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={60}
                  fill="#8884d8"
                >
                  {chainAllocation.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value)} />
              </RechartsPieChart>
            </ResponsiveContainer>
            <div className="flex-1 ml-4 space-y-2">
              {chainAllocation.map((chain, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: chain.color }}
                    />
                    <span className="text-sm font-medium">{chain.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold">{formatPercentage(chain.percentage, 1)}</div>
                    <div className="text-xs text-gray-500">
                      {formatBalance(chain.balance, chain.currency)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chain Details */}
      <div className="space-y-3">
        <h3 className="text-lg font-medium text-gray-900 flex items-center">
          <Wallet className="w-5 h-5 mr-2" />
          Chain Balances
        </h3>
        {portfolio && Object.entries(portfolio).map(([chain, data]) => (
          <motion.div
            key={chain}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
          >
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-gray-400 to-gray-600 rounded-full flex items-center justify-center text-white font-bold">
                {chain.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-gray-900 capitalize">{chain}</p>
                <p className="text-sm text-gray-500">
                  {data.error ? 'Connection Error' : 'Connected'}
                </p>
              </div>
            </div>
            
            <div className="text-right">
              {data.error ? (
                <p className="text-sm text-red-500">{data.error}</p>
              ) : (
                <>
                  <p className="font-semibold text-gray-900">
                    {formatBalance(data.balance, data.currency)}
                  </p>
                  <p className="text-sm text-gray-500">
                    ≈ {formatCurrency((parseFloat(data.balance) || 0) * 2.5)}
                  </p>
                </>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500 text-center">
          💡 This is a demo dashboard. Real implementation would connect to price feeds and display actual balances.
        </p>
      </div>
    </motion.div>
  );
};

export default PortfolioDashboard;