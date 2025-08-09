import { useState, useEffect } from 'react';
import { HelloNearContract } from '../../config';
import { Cards } from '@/components/cards';
import { useWalletSelector } from '@near-wallet-selector/react-hook';

// Contract that the app will interact with
const CONTRACT = HelloNearContract;

export default function HelloNear() {
  const { signedAccountId, viewFunction, callFunction } = useWalletSelector();

  const [greeting, setGreeting] = useState('loading...');
  const [newGreeting, setNewGreeting] = useState('loading...');
  const [loggedIn, setLoggedIn] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);

  useEffect(() => {
    viewFunction({ contractId: CONTRACT, method: 'get_greeting' }).then(
      greeting => setGreeting(greeting)
    );
  }, []);

  useEffect(() => {
    setLoggedIn(!!signedAccountId);
  }, [signedAccountId]);

  const saveGreeting = async () => {
    setShowSpinner(true);
    await callFunction({ contractId: CONTRACT, method: 'set_greeting', args: { greeting: newGreeting } });
    const greeting = await viewFunction({ contractId: CONTRACT, method: 'get_greeting' });
    setGreeting(greeting);
    setShowSpinner(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold text-sm">N</span>
                </div>
                <h1 className="text-xl font-bold text-card-foreground">
                  Hello NEAR
                </h1>
              </div>
              <span className="text-xs bg-green-500/20 text-green-600 dark:text-green-400 px-2 py-1 rounded-full">
                Smart Contract Demo
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          <div className="bg-card rounded-lg shadow-sm border p-6">
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">
                Interacting with the contract: &nbsp;
                <code className="bg-muted px-2 py-1 rounded font-mono text-sm accent-color">
                  {CONTRACT}
                </code>
              </p>

              <div className="space-y-6">
                <h2 className="h2 text-center">
                  The contract says: <code className="accent-color">{greeting}</code>
                </h2>
                
                {loggedIn ? (
                  <div className="flex items-center justify-center space-x-4 max-w-md mx-auto">
                    <input
                      type="text"
                      className="flex-1 px-4 py-2 border border-border bg-background text-foreground rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Store a new greeting"
                      onChange={t => setNewGreeting(t.target.value)}
                    />
                    <button 
                      className="btn-primary flex items-center space-x-2"
                      onClick={saveGreeting}
                      disabled={showSpinner}
                    >
                      {showSpinner ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      ) : (
                        <span>Save</span>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-muted-foreground">Please login to change the greeting</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <Cards />
        </div>
      </main>
    </div>
  );
}