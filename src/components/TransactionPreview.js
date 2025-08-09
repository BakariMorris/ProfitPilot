import React from 'react';
import { motion } from 'framer-motion';
import { Play, Clock, AlertTriangle, DollarSign, Zap, Shield } from 'lucide-react';

const TransactionPreview = ({ preview, parsedData, onExecute, isExecuting }) => {
  if (!preview) return null;

  const getRiskColor = (level) => {
    switch (level) {
      case 'low': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'high': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-200';
    }
  };

  const getChainIcon = (chain) => {
    const icons = {
      ethereum: '⟠',
      near: 'Ⓝ',
      solana: '◎',
      polygon: '⬟'
    };
    return icons[chain] || '⚈';
  };

  const getChainColor = (chain) => {
    const colors = {
      ethereum: 'bg-blue-500',
      near: 'bg-green-500',
      solana: 'bg-purple-500',
      polygon: 'bg-indigo-500'
    };
    return colors[chain] || 'bg-gray-500';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg border border-gray-200 p-4 mt-3"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <DollarSign className="w-5 h-5 text-green-600" />
          <h3 className="font-medium text-gray-900">{preview.summary}</h3>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>~{Math.floor(preview.estimatedTime / 60)}m {preview.estimatedTime % 60}s</span>
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-3 mb-4">
        {preview.steps.map((step, index) => (
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
          >
            {/* Step number */}
            <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium">
              {step.id}
            </div>

            {/* Chain indicator */}
            <div className={`w-8 h-8 ${getChainColor(step.chain)} rounded-full flex items-center justify-center text-white font-bold`}>
              {getChainIcon(step.chain)}
            </div>

            {/* Step details */}
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-900">{step.description}</p>
              <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
                <span>Gas: ~${step.estimatedGas.toFixed(4)}</span>
                <span className="capitalize">{step.chain}</span>
                {step.amount && <span>{step.amount} {step.asset}</span>}
              </div>
            </div>

            {/* Status indicator */}
            <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
          </motion.div>
        ))}
      </div>

      {/* Risk Assessment */}
      {preview.risks && preview.risks.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-900 mb-2 flex items-center">
            <Shield className="w-4 h-4 mr-1" />
            Risk Assessment
          </h4>
          <div className="space-y-2">
            {preview.risks.map((risk, index) => (
              <div key={index} className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
                <span className={`px-2 py-1 rounded text-xs font-medium ${getRiskColor(risk.level)}`}>
                  {risk.level.toUpperCase()}
                </span>
                <span className="text-sm text-gray-700">{risk.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-4 text-center">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="text-lg font-semibold text-blue-600">{preview.totalSteps}</div>
          <div className="text-xs text-blue-500">Total Steps</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3">
          <div className="text-lg font-semibold text-green-600">
            {preview.steps.reduce((sum, step) => sum + step.estimatedGas, 0).toFixed(4)}
          </div>
          <div className="text-xs text-green-500">Est. Gas ($)</div>
        </div>
        <div className="bg-purple-50 rounded-lg p-3">
          <div className="text-lg font-semibold text-purple-600">
            {parsedData ? `$${parsedData.totalAmount}` : 'N/A'}
          </div>
          <div className="text-xs text-purple-500">Total Value</div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex space-x-3">
        <button
          onClick={onExecute}
          disabled={isExecuting}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg font-medium transition-colors ${
            isExecuting
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-green-500 text-white hover:bg-green-600'
          }`}
        >
          {isExecuting ? (
            <>
              <Zap className="w-4 h-4 animate-pulse" />
              <span>Executing...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Execute Plan</span>
            </>
          )}
        </button>
        
        <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
          Modify
        </button>
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-gray-500 text-center mt-3">
        ⚠️ This is a demo. Transactions will be simulated on testnet.
      </p>
    </motion.div>
  );
};

export default TransactionPreview;