import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Clock, AlertTriangle, DollarSign, Zap, Shield, Edit2, Trash2, Check, X, Plus } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatTransactionAmount, formatPercentage, formatBalance } from '../utils/formatNumber';

const TransactionPreview = ({ preview, onExecute, onCancel, isExecuting, onPreviewUpdate, shadeAgentStatus }) => {
  const [isModifying, setIsModifying] = useState(false);
  const [editingStepId, setEditingStepId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [previewSteps, setPreviewSteps] = useState(preview?.steps || []);

  // Update local steps when preview changes
  React.useEffect(() => {
    if (preview?.steps) {
      setPreviewSteps(preview.steps);
    }
  }, [preview?.steps]);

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
    if (!chain) return '💎'; // Diamond for hold transactions
    const icons = {
      ethereum: '⟠',
      near: 'Ⓝ',
      solana: '◎',
      polygon: '⬟'
    };
    return icons[chain] || '⚈';
  };

  const getChainColor = (chain) => {
    if (!chain) return 'bg-gray-500'; // Gray for hold transactions
    const colors = {
      ethereum: 'bg-blue-500',
      near: 'bg-green-500',
      solana: 'bg-purple-500',
      polygon: 'bg-indigo-500'
    };
    return colors[chain] || 'bg-gray-500';
  };

  const handleEditStep = (step) => {
    setEditingStepId(step.id);
    setEditForm({
      description: step.description,
      amount: step.amount || '',
      asset: step.asset || '',
      chain: step.chain
    });
  };

  const handleSaveEdit = (stepId) => {
    const updatedSteps = previewSteps.map(step => 
      step.id === stepId 
        ? { ...step, ...editForm }
        : step
    );
    setPreviewSteps(updatedSteps);
    setEditingStepId(null);
    setEditForm({});
    
    // Update the parent component
    if (onPreviewUpdate) {
      onPreviewUpdate({
        ...preview,
        steps: updatedSteps
      });
    }
  };

  const handleCancelEdit = () => {
    setEditingStepId(null);
    setEditForm({});
  };

  const handleRemoveStep = (stepId) => {
    const updatedSteps = previewSteps.filter(step => step.id !== stepId);
    setPreviewSteps(updatedSteps);
    
    // Update the parent component
    if (onPreviewUpdate) {
      onPreviewUpdate({
        ...preview,
        steps: updatedSteps
      });
    }
  };

  const handleAddStep = () => {
    const newStep = {
      id: Math.max(...previewSteps.map(s => s.id), 0) + 1,
      description: 'New investment step',
      amount: 100,
      asset: 'USDC',
      chain: 'near',
      estimatedGas: 0.01
    };
    
    const updatedSteps = [...previewSteps, newStep];
    setPreviewSteps(updatedSteps);
    
    if (onPreviewUpdate) {
      onPreviewUpdate({
        ...preview,
        steps: updatedSteps
      });
    }
  };

  const toggleModifying = () => {
    setIsModifying(!isModifying);
    if (editingStepId) {
      handleCancelEdit();
    }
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

      {/* Shade Agent Status */}
      {shadeAgentStatus && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${shadeAgentStatus.ready ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
              <span className="text-sm font-medium text-blue-900">
                NEAR Shade Agent {shadeAgentStatus.ready ? 'Ready' : 'Connecting...'}
              </span>
              <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">
                {shadeAgentStatus.mode}
              </span>
            </div>
            {shadeAgentStatus.currentStep !== null && (
              <span className="text-xs text-blue-600">
                Executing Step {shadeAgentStatus.currentStep + 1}
              </span>
            )}
          </div>
          <p className="text-xs text-blue-700 mt-1">
            Each step will be executed via Shade Agent with natural language prompts
          </p>
        </div>
      )}

      {/* Steps */}
      <div className="space-y-3 mb-4">
        {previewSteps.map((step, index) => {
          const isCurrentStep = shadeAgentStatus?.currentStep === index;
          let stepBgColor = isCurrentStep ? 'bg-blue-100 border-blue-300 border' : 'bg-gray-50';
          if (editingStepId === step.id) {
            stepBgColor = 'bg-blue-50 border border-blue-200';
          }
          
          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-3 ${stepBgColor} rounded-lg`}
            >
              {editingStepId === step.id ? (
                // Edit mode
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-medium">
                      {step.id}
                    </div>
                    <input
                      type="text"
                      value={editForm.description}
                      onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                      className="flex-1 px-3 py-1 border border-gray-300 rounded text-sm"
                      placeholder="Step description"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-3 ml-9">
                    <input
                      type="number"
                      value={editForm.amount}
                      onChange={(e) => setEditForm({...editForm, amount: parseFloat(e.target.value) || 0})}
                      className="w-20 px-2 py-1 border border-gray-300 rounded text-xs"
                      placeholder="Amount"
                    />
                    <input
                      type="text"
                      value={editForm.asset}
                      onChange={(e) => setEditForm({...editForm, asset: e.target.value})}
                      className="w-16 px-2 py-1 border border-gray-300 rounded text-xs"
                      placeholder="Asset"
                    />
                    <select
                      value={editForm.chain}
                      onChange={(e) => setEditForm({...editForm, chain: e.target.value})}
                      className="px-2 py-1 border border-gray-300 rounded text-xs"
                    >
                      <option value="near">NEAR</option>
                      <option value="ethereum">Ethereum</option>
                      <option value="solana">Solana</option>
                      <option value="polygon">Polygon</option>
                    </select>
                  </div>

                  <div className="flex items-center space-x-2 ml-9">
                    <button
                      onClick={() => handleSaveEdit(step.id)}
                      className="flex items-center space-x-1 px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
                    >
                      <Check className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="flex items-center space-x-1 px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
                    >
                      <X className="w-3 h-3" />
                      <span>Cancel</span>
                    </button>
                  </div>
                </div>
              ) : (
                // View mode
                <div className="flex items-center space-x-3">
                  {/* Step number */}
                  <div className={`w-6 h-6 ${isCurrentStep ? 'bg-blue-600 animate-pulse' : 'bg-blue-500'} text-white rounded-full flex items-center justify-center text-xs font-medium`}>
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
                      <span>Gas: ~{formatCurrency(step.estimatedGas, '$', 4)}</span>
                      <span className="capitalize">{step.chain || 'secure hold'}</span>
                      {step.amount && <span>{formatTransactionAmount(step.amount, step.asset)}</span>}
                    </div>
                  </div>

                  {/* Modification buttons */}
                  {isModifying && (
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleEditStep(step)}
                        className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                        title="Edit step"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleRemoveStep(step.id)}
                        className="p-1 text-red-600 hover:bg-red-100 rounded"
                        title="Remove step"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Status indicator */}
                  {!isModifying && (
                    <div className={`w-3 h-3 ${isCurrentStep ? 'bg-blue-500' : 'bg-gray-300'} rounded-full`}></div>
                  )}
                </div>
              )}
            </motion.div>
          );
        })}
        
        {/* Add new step button */}
        {isModifying && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={handleAddStep}
            className="w-full p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-blue-300 hover:text-blue-600 transition-colors flex items-center justify-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Step</span>
          </motion.button>
        )}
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
          <div className="text-lg font-semibold text-blue-600">{previewSteps.length || 0}</div>
          <div className="text-xs text-blue-500">Total Steps</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3">
          <div className="text-lg font-semibold text-green-600">
            {formatCurrency(previewSteps.reduce((sum, step) => sum + (step.estimatedGas || 0), 0), '$', 4)}
          </div>
          <div className="text-xs text-green-500">Est. Gas ($)</div>
        </div>
        <div className="bg-purple-50 rounded-lg p-3">
          <div className="text-lg font-semibold text-purple-600">
            {formatCurrency(previewSteps.reduce((sum, step) => sum + (step.amount || 0), 0))}
          </div>
          <div className="text-xs text-purple-500">Total Value(USD)</div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex space-x-3">
        <button
          onClick={onExecute}
          disabled={isExecuting || !shadeAgentStatus?.ready || isModifying}
          className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-lg font-medium transition-colors ${
            isExecuting
              ? 'bg-blue-200 text-blue-700 cursor-not-allowed'
              : !shadeAgentStatus?.ready || isModifying
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-blue-500 text-white hover:bg-blue-600'
          }`}
        >
          {isExecuting ? (
            <>
              <Zap className="w-4 h-4 animate-pulse" />
              <span>Executing via Shade Agent...</span>
            </>
          ) : !shadeAgentStatus?.ready ? (
            <>
              <Clock className="w-4 h-4" />
              <span>Waiting for Shade Agent...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Execute via Shade Agent</span>
            </>
          )}
        </button>
        
        <button 
          onClick={toggleModifying}
          disabled={isExecuting}
          className={`px-4 py-2 border rounded-lg font-medium transition-colors ${
            isModifying
              ? 'bg-blue-500 text-white border-blue-500 hover:bg-blue-600'
              : 'border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          {isModifying ? (
            <>
              <Check className="w-4 h-4 inline mr-1" />
              Done
            </>
          ) : (
            <>
              <Edit2 className="w-4 h-4 inline mr-1" />
              Modify
            </>
          )}
        </button>

        {isModifying && onCancel && (
          <button 
            onClick={onCancel}
            className="px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 transition-colors"
          >
            <X className="w-4 h-4 inline mr-1" />
            Cancel
          </button>
        )}
      </div>

      {/* Disclaimer */}
      <p className="text-xs text-gray-500 text-center mt-3">
        ⚠️ This is a demo. Transactions will be simulated on testnet.
      </p>
    </motion.div>
  );
};

export default TransactionPreview;