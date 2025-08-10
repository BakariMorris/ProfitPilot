import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Circle, Zap } from 'lucide-react';
import { formatTransactionAmount, formatCompact } from '../utils/formatNumber';

const PathVisualization = ({ actions }) => {
  const [animationProgress, setAnimationProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnimationProgress(prev => (prev + 1) % 100);
    }, 50);

    return () => clearInterval(timer);
  }, []);

  if (!actions || actions.length === 0) return null;

  const getChainColor = (chain) => {
    if (!chain) return '#6B7280'; // Gray for hold transactions
    const colors = {
      ethereum: '#627EEA',
      near: '#00C08B',
      solana: '#9945FF',
      polygon: '#8247E5'
    };
    return colors[chain] || '#6B7280';
  };

  const getChainIcon = (chain) => {
    if (!chain) return '💎'; // Diamond for hold transactions
    const icons = {
      ethereum: '⟠',
      near: 'Ⓝ',
      solana: '◎',
      polygon: '⬟'
    };
    return icons[chain] || '⚈';
  };

  const getActionIcon = (type) => {
    const icons = {
      invest: '💰',
      stake: '🔒',
      hold: '💎',
      swap: '🔄'
    };
    return icons[type] || '⚡';
  };

  const totalSteps = actions.length;

  return (
    <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-lg p-6 mt-4">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-white font-medium flex items-center">
          <Zap className="w-5 h-5 mr-2 text-yellow-400" />
          Cross-Chain Transaction Path
        </h3>
        <div className="text-xs text-gray-300">
          {totalSteps} step{totalSteps !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Path visualization */}
      <div className="relative">
        {/* Background path */}
        <svg
          className="absolute inset-0 w-full h-24"
          viewBox="0 0 400 96"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id="pathGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#374151" />
              <stop offset="100%" stopColor="#6B7280" />
            </linearGradient>
            <linearGradient id="activeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>
          
          {/* Base path */}
          <path
            d="M 20 48 Q 100 20, 180 48 T 380 48"
            stroke="url(#pathGradient)"
            strokeWidth="2"
            fill="none"
            opacity="0.3"
          />
          
          {/* Animated path */}
          <motion.path
            d="M 20 48 Q 100 20, 180 48 T 380 48"
            stroke="url(#activeGradient)"
            strokeWidth="3"
            fill="none"
            strokeDasharray="8 4"
            strokeDashoffset={-animationProgress * 2}
            opacity="0.8"
          />
          
          {/* Energy particles */}
          {[0, 1, 2].map((index) => (
            <motion.circle
              key={index}
              r="3"
              fill="#3B82F6"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: index * 0.7,
                ease: "linear"
              }}
            >
              <animateMotion
                dur="2s"
                repeatCount="indefinite"
                begin={`${index * 0.7}s`}
              >
                <mpath href="#path" />
              </animateMotion>
            </motion.circle>
          ))}
        </svg>

        {/* Action nodes */}
        <div className="relative z-10 flex justify-between items-center h-24">
          {actions.map((action, index) => {
            const xPosition = (index / Math.max(totalSteps - 1, 1)) * 100;
            
            return (
              <motion.div
                key={index}
                className="flex flex-col items-center"
                style={{ left: `${xPosition}%` }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.2 }}
              >
                {/* Chain indicator */}
                <motion.div
                  className="w-12 h-12 rounded-full flex items-center justify-center mb-2 border-2 border-white shadow-lg"
                  style={{ backgroundColor: getChainColor(action.chain) }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <span className="text-white font-bold text-lg">
                    {getChainIcon(action.chain)}
                  </span>
                </motion.div>

                {/* Action details */}
                <div className="bg-gray-700 rounded-lg px-3 py-1 min-w-20">
                  <div className="text-xs text-center">
                    <div className="text-white font-medium">
                      {getActionIcon(action.type)} {action.type}
                    </div>
                    <div className="text-gray-300 mt-1">
                      {formatTransactionAmount(action.amount, action.asset)}
                    </div>
                    <div className="text-gray-400 capitalize text-xs">
                      {action.chain || 'secure hold'}
                    </div>
                  </div>
                </div>

                {/* Connection arrow */}
                {index < totalSteps - 1 && (
                  <motion.div
                    className="absolute top-6 left-1/2 transform -translate-y-1/2"
                    style={{ 
                      left: `${xPosition + (100 / Math.max(totalSteps - 1, 1)) / 2}%`,
                      zIndex: -1 
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: (index + 1) * 0.2 }}
                  >
                    <ArrowRight className="w-4 h-4 text-blue-400" />
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Stats bar */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center">
        <div className="bg-gray-700 rounded-lg p-3">
          <div className="text-lg font-bold text-blue-400">
            {new Set(actions.map(a => a.chain)).size}
          </div>
          <div className="text-xs text-gray-300">Chains</div>
        </div>
        <div className="bg-gray-700 rounded-lg p-3">
          <div className="text-lg font-bold text-purple-400">
            {formatCompact(actions.reduce((sum, a) => sum + (a.amount || 0), 0))}
          </div>
          <div className="text-xs text-gray-300">Total Value</div>
        </div>
        <div className="bg-gray-700 rounded-lg p-3">
          <div className="text-lg font-bold text-green-400">
            ~{Math.ceil(actions.length * 30 / 60)}m
          </div>
          <div className="text-xs text-gray-300">Est. Time</div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        {Object.entries({
          ethereum: '⟠ Ethereum',
          near: 'Ⓝ NEAR',
          solana: '◎ Solana',
          polygon: '⬟ Polygon'
        }).map(([chain, label]) => (
          <div
            key={chain}
            className="flex items-center space-x-1 bg-gray-700 rounded-full px-3 py-1"
          >
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: getChainColor(chain) }}
            />
            <span className="text-xs text-gray-300">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PathVisualization;