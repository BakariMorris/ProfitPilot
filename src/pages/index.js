import React, { useState, useEffect } from 'react';
import { useWalletSelector } from '@near-wallet-selector/react-hook';
import { Toaster } from 'react-hot-toast';
import ConversationalUI from '@/components/ConversationalUI';
import PortfolioDashboard from '@/components/PortfolioDashboard';
import { chainAbstraction } from '@/services/chain-abstraction';

export default function Home() {
  const [activeTab, setActiveTab] = useState('chat');
  const [isInitialized, setIsInitialized] = useState(false);
  const { isSignedIn } = useWalletSelector();

  useEffect(() => {
    const initializeChainAbstraction = async () => {
      try {
        const result = await chainAbstraction.initialize();
        if (result.success) {
          setIsInitialized(true);
        }
      } catch (error) {
        console.error('Failed to initialize chain abstraction:', error);
      }
    };

    initializeChainAbstraction();
  }, []);

  const TabButton = ({ id, label, icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-colors ${
        activeTab === id
          ? 'bg-blue-500 text-white'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );

  return (
    <>
      <Toaster position="top-right" />
      
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-sm">AI</span>
                  </div>
                  <h1 className="text-xl font-bold text-gray-900">
                    Investment Copilot
                  </h1>
                </div>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                  NEAR Chain Abstraction
                </span>
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex space-x-2">
                  <TabButton id="chat" label="AI Chat" icon="🤖" />
                  <TabButton id="portfolio" label="Portfolio" icon="📊" />
                </div>
                
                <div className={`px-3 py-2 rounded-lg text-sm ${
                  isSignedIn 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {isSignedIn ? '🟢 Connected' : '🟡 Connect Wallet'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {!isInitialized ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600">Initializing chain abstraction layer...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {activeTab === 'chat' && (
                <div className="bg-white rounded-lg shadow-sm border">
                  <ConversationalUI />
                </div>
              )}

              {activeTab === 'portfolio' && (
                <div className="space-y-6">
                  <PortfolioDashboard />
                  
                  {/* Feature highlights */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white rounded-lg border p-6 text-center">
                      <div className="text-3xl mb-3">🤖</div>
                      <h3 className="font-semibold text-gray-900 mb-2">AI-Powered</h3>
                      <p className="text-sm text-gray-600">
                        Natural language processing for investment commands
                      </p>
                    </div>
                    
                    <div className="bg-white rounded-lg border p-6 text-center">
                      <div className="text-3xl mb-3">⚡</div>
                      <h3 className="font-semibold text-gray-900 mb-2">Cross-Chain</h3>
                      <p className="text-sm text-gray-600">
                        Execute transactions across multiple blockchains seamlessly
                      </p>
                    </div>
                    
                    <div className="bg-white rounded-lg border p-6 text-center">
                      <div className="text-3xl mb-3">📊</div>
                      <h3 className="font-semibold text-gray-900 mb-2">Real-time</h3>
                      <p className="text-sm text-gray-600">
                        Live portfolio tracking and performance analytics
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white border-t mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="text-center text-sm text-gray-500 space-y-2">
              <p>🚀 Powered by NEAR Chain Abstraction • Built for NEAR Hackathon</p>
              <p>
                Demo app showcasing AI-powered cross-chain investment automation
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}