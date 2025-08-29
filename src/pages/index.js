import React, { useState, useEffect, useCallback, memo, useRef } from 'react';
import { useWalletSelector } from '@near-wallet-selector/react-hook';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import IsolatedConversationalUI from '@/components/IsolatedConversationalUI';
import { chainAbstraction } from '@/services/chain-abstraction';
import "@near-wallet-selector/modal-ui/styles.css"
import { setupWalletSelector } from "@near-wallet-selector/core";
import { setupModal } from "@near-wallet-selector/modal-ui";
import { setupMyNearWallet } from "@near-wallet-selector/my-near-wallet";
// Dynamic imports for meteor wallet to avoid ES module issues
import { setupBitteWallet } from "@near-wallet-selector/bitte-wallet";
import { setupEthereumWallets } from "@near-wallet-selector/ethereum-wallets";
import { setupHotWallet } from "@near-wallet-selector/hot-wallet";
import { setupLedger } from "@near-wallet-selector/ledger";
import { setupSender } from "@near-wallet-selector/sender";
import { setupHereWallet } from "@near-wallet-selector/here-wallet";
import { setupNearMobileWallet } from "@near-wallet-selector/near-mobile-wallet";
import { setupWelldoneWallet } from "@near-wallet-selector/welldone-wallet";
import { setupNearWallet } from "@near-wallet-selector/near-wallet";
import { wagmiAdapter, web3Modal } from "@/wallets/web3modal";

export default function Home() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [walletConnectReady, setWalletConnectReady] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [localAccountId, setLocalAccountId] = useState(null);
  const { accounts, accountId, isSignedIn: contextIsSignedIn } = useWalletSelector();
  
  const modalRef = useRef(null);
  useEffect(() => {
    const initializeWalletSelect = async () => {
      // Dynamic import meteor wallet modules
      const { setupMeteorWallet } = await import("@near-wallet-selector/meteor-wallet");
      const { setupMeteorWalletApp } = await import("@near-wallet-selector/meteor-wallet-app");
      
      const selector = await setupWalletSelector({
        network: "testnet",
        modules: [
          await setupMeteorWallet(),
          setupEthereumWallets({ wagmiConfig: wagmiAdapter.wagmiConfig, web3Modal }),
          setupBitteWallet(),
          await setupMeteorWalletApp({ contractId: "test.testnet" }),
          setupHotWallet(),
          setupLedger(),
          setupSender(),
          setupHereWallet(),
          setupNearMobileWallet(),
          setupWelldoneWallet(),
          setupMyNearWallet(),
          setupNearWallet(),
        ],
      });

      
      modalRef.current = await setupModal(selector, {
        contractId: "test.testnet",
      });
      console.log(modalRef.current, 'Bakari modal');
      setWalletConnectReady(true);

      // Listen for wallet connection events
      const subscription = selector.store.observable.subscribe((state) => {
        console.log('Wallet state changed:', state);
        
        if (state.accounts.length > 0) {
          console.log('User connected wallet:', state.accounts[0].accountId);
          
          // Update local state when user connects
          setIsSignedIn(true);
          setLocalAccountId(state.accounts[0].accountId);
        } else {
          // Update state when user disconnects
          setIsSignedIn(false);
          setLocalAccountId(null);
        }
      });

      // Store subscription for cleanup
      return () => subscription.unsubscribe();
    };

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
    initializeWalletSelect();
  }, []);

  useEffect(() => {
    if (isSignedIn && localAccountId) {
      toast.success(`Connected to ${localAccountId}`);
    }
  }, [isSignedIn, localAccountId]);

  const handleWalletAction = async () => {
      if (modalRef.current) {
        modalRef.current.show();
      } else {
        console.warn('Modal not available');
        toast.error('Wallet connection not ready');
      }
  };



  const FeatureHighlights = memo(() => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="text-center">
        <CardHeader className="pb-4">
          <div className="text-3xl mb-2">🤖</div>
          <CardTitle className="text-lg">AI-Powered</CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription>
            Natural language processing for investment commands
          </CardDescription>
        </CardContent>
      </Card>
      
      <Card className="text-center">
        <CardHeader className="pb-4">
          <div className="text-3xl mb-2">⚡</div>
          <CardTitle className="text-lg">Cross-Chain</CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription>
            Execute transactions across multiple blockchains seamlessly
          </CardDescription>
        </CardContent>
      </Card>
      
      <Card className="text-center">
        <CardHeader className="pb-4">
          <div className="text-3xl mb-2">📊</div>
          <CardTitle className="text-lg">Real-time</CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription>
            Live portfolio tracking and performance analytics
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  ));
  FeatureHighlights.displayName = 'FeatureHighlights';

  const ChatContainer = memo(() => (
    <IsolatedConversationalUI />
  ));
  ChatContainer.displayName = 'ChatContainer';

  const Header = memo(() => (
    <header className="bg-card shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm font-bold">
                  AI
                </AvatarFallback>
              </Avatar>
              <h1 className="text-xl font-bold text-foreground">
                ProfitPilot
              </h1>
            </div>
            <Badge variant="secondary" className="bg-green-500/20 text-green-600 dark:text-green-400">
              NEAR Chain Abstraction
            </Badge>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex space-x-2">
              <Button variant="default" size="sm" className="flex items-center gap-2">
                🤖 AI Chat
              </Button>
              <Link href="/portfolio">
                <Button variant="ghost" size="sm" className="flex items-center gap-2">
                  📊 Portfolio
                </Button>
              </Link>
            </div>
            
            <Button
              onClick={handleWalletAction}
              variant={isSignedIn ? "default" : "secondary"}
              size="sm"
              className={isSignedIn ? "bg-green-500/20 text-green-600 hover:bg-green-500/30 border-green-500/30" : ""}
            >
              {isSignedIn ? (
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  {localAccountId ? localAccountId.length > 20 ? `${localAccountId.slice(0, 8)}...${localAccountId.slice(-8)}` : localAccountId : 'Connected'}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                  {walletConnectReady ? 'Connect Wallet' : 'Initializing...'}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>
    </header>
  ));
  Header.displayName = 'Header';

  return (
    <>
      <Toaster position="top-right" />
      
      <div className="min-h-screen">
        <Header />

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {!isInitialized ? (
            <Card className="mx-auto max-w-md">
              <CardContent className="pt-6">
                <div className="flex flex-col items-center space-y-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  <div className="text-center">
                    <CardTitle className="text-lg mb-2">Initializing</CardTitle>
                    <CardDescription>Setting up chain abstraction layer...</CardDescription>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-8">
              <div>
                <h1 className="text-3xl font-bold mb-2">AI Investment Assistant</h1>
                <p className="text-muted-foreground">Tell me what you'd like to invest in and I'll help you create and execute a personalized investment plan</p>
              </div>
              
              <ChatContainer />
              
              <Separator className="my-8" />
              
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-6">Platform Features</h2>
                <FeatureHighlights />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="bg-card border-t mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Separator className="mb-6" />
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center space-x-2">
                <Avatar className="h-6 w-6">
                  <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs">
                    🚀
                  </AvatarFallback>
                </Avatar>
                <Badge variant="outline">Powered by NEAR Chain Abstraction</Badge>
                <Badge variant="outline">Built for NEAR Hackathon</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Demo app showcasing AI-powered cross-chain investment automation
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}