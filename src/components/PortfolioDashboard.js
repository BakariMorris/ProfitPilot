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
import { LineChart, Line, PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from './ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-16 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Separator />
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <PieChart className="w-5 h-5 mr-2" />
                Portfolio Overview
              </CardTitle>
              <CardDescription>
                Last updated: {lastUpdated?.toLocaleTimeString() || 'Never'}
              </CardDescription>
            </div>
            <Button
              onClick={loadPortfolio}
              disabled={loading}
              variant="outline"
              size="sm"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Total Value */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
            >
              <Card className="bg-gradient-to-r from-blue-500 to-purple-600 border-0">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between text-white">
                    <div>
                      <CardDescription className="text-blue-100 text-sm">Total Portfolio Value</CardDescription>
                      <CardTitle className="text-2xl font-bold text-white">{formatCurrency(totalValue)}</CardTitle>
                    </div>
                    <DollarSign className="w-8 h-8 text-blue-200" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Day Change */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <Card className={dayChange.isPositive ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800'}>
                <CardContent className="p-4">
                  <div className={`flex items-center justify-between ${
                    dayChange.isPositive ? 'text-green-900' : 'text-red-900'
                  }`}>
                    <div>
                      <CardDescription className={`text-sm ${
                        dayChange.isPositive ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'
                      }`}>24h Change</CardDescription>
                      <div className="flex items-center space-x-1">
                        <CardTitle className="text-xl font-bold">
                          {dayChange.isPositive ? '+' : '-'}{formatCurrency(dayChange.amount)}
                        </CardTitle>
                        <Badge variant="outline" className={dayChange.isPositive ? 'border-green-300' : 'border-red-300'}>
                          {formatPercentage(dayChange.percentage, 1)}
                        </Badge>
                      </div>
                    </div>
                    {dayChange.isPositive ? 
                      <TrendingUp className="w-8 h-8 opacity-75" /> : 
                      <TrendingDown className="w-8 h-8 opacity-75" />
                    }
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Active Chains */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-muted/50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardDescription>Active Chains</CardDescription>
                      <CardTitle className="text-2xl font-bold">
                        {portfolio ? Object.keys(portfolio).length : 0}
                      </CardTitle>
                    </div>
                    <Zap className="w-8 h-8 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Performance Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <Activity className="w-5 h-5 mr-2" />
                  Performance (7 days)
                </CardTitle>
              </CardHeader>
              <CardContent>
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
              </CardContent>
            </Card>

            {/* Chain Allocation */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-lg">
                  <PieChart className="w-5 h-5 mr-2" />
                  Chain Allocation
                </CardTitle>
              </CardHeader>
              <CardContent>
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
                <div key={index} className="flex items-center justify-between p-2 rounded-md bg-muted/50">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: chain.color }}
                    />
                    <span className="text-sm font-medium">{chain.name}</span>
                  </div>
                  <div className="text-right space-y-1">
                    <Badge variant="secondary" className="text-xs">
                      {formatPercentage(chain.percentage, 1)}
                    </Badge>
                    <div className="text-xs text-muted-foreground">
                      {formatBalance(chain.balance, chain.currency)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
              </CardContent>
            </Card>
          </div>

      {/* Chain Details */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Wallet className="w-5 h-5" />
          <h3 className="text-lg font-semibold">Chain Balances</h3>
        </div>
        <Separator />
            {portfolio && Object.entries(portfolio).map(([chain, data]) => (
              <motion.div key={chain} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                <Card className="bg-muted/30">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-10 h-10">
                          <AvatarFallback className="bg-gradient-to-r from-muted-foreground to-primary text-primary-foreground font-bold">
                            {chain.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-base capitalize">{chain}</CardTitle>
                          <Badge variant={data.error ? 'destructive' : 'secondary'} className="text-xs">
                            {data.error ? 'Connection Error' : 'Connected'}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        {data.error ? (
                          <p className="text-sm text-destructive">{data.error}</p>
                        ) : (
                          <>
                            <div className="font-semibold">
                              {formatBalance(data.balance, data.currency)}
                            </div>
                            <CardDescription className="text-sm">
                              ≈ {formatCurrency((parseFloat(data.balance) || 0) * 2.5)}
                            </CardDescription>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t">
            <p className="text-xs text-muted-foreground text-center">
              💡 This is a demo dashboard. Real implementation would connect to price feeds and display actual balances.
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default PortfolioDashboard;