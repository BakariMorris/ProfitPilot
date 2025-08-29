import React, { useState, useRef, useEffect, memo, useCallback, useMemo } from 'react';
import { Send, Bot, User, AlertCircle, CheckCircle, Clock, TrendingUp, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWalletSelector } from '@near-wallet-selector/react-hook';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { aiParser } from '../services/ai-parser';
import { chainAbstraction } from '../services/chain-abstraction';
import { shadeAgent } from '../services/shade-agent';
import { assetManagement } from '../services/asset-management';
import TransactionPreview from './TransactionPreview';
import PathVisualization from './PathVisualization';
import { ControlledForm } from './ControlledForm';
import { THEME_COLORS } from '../constants/theme';
import { formatCurrency, formatTransactionAmount, formatBalance } from '../utils/formatNumber';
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
import { wagmiAdapter, web3Modal } from "../wallets/web3modal";

// Optimized Message component with deep comparison to prevent unnecessary re-renders
const Message = memo(({ message, onExecute, onCancel, isShadeAgentReady, shadeAgentStatus }) => {
  // Memoize computed values
  const messageClasses = useMemo(() => 
    `flex items-start space-x-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`,
    [message.type]
  );

  const bubbleClasses = useMemo(() => 
    `max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
      message.type === 'user' 
        ? 'bg-blue-500 text-white ml-auto' 
        : message.isError
          ? 'bg-red-50 border border-red-200 text-red-700'
          : message.isSuccess
            ? 'bg-green-50 border border-green-200 text-green-700'
            : 'text-gray-700'
    }`,
    [message.type, message.isError, message.isSuccess]
  );

  const bubbleStyle = useMemo(() => 
    message.type === 'bot' && !message.isError && !message.isSuccess ? 
      { backgroundColor: THEME_COLORS.BOT_MESSAGE_BACKGROUND } : {},
    [message.type, message.isError, message.isSuccess]
  );

  const timeString = useMemo(() => 
    message.timestamp.toLocaleTimeString(),
    [message.timestamp]
  );

  return (
    <div className={messageClasses}>
      {message.type === 'bot' && (
        <Avatar className="flex-shrink-0 w-8 h-8">
          <AvatarFallback className="bg-primary text-primary-foreground">
            <Bot className="w-4 h-4" />
          </AvatarFallback>
        </Avatar>
      )}
      
      <div className={bubbleClasses} style={bubbleStyle}>
        <div className="flex items-center space-x-2">
          {message.isLoading && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
          )}
          {message.isError && <AlertCircle className="w-4 h-4" />}
          {message.isSuccess && <CheckCircle className="w-4 h-4" />}
          <p className="text-sm leading-relaxed">{message.content}</p>
        </div>
        
        {/* Inline Transaction Preview */}
        {message.hasPreview && message.previewData && (
          <div className="mt-4">
            <Card>
              <CardContent className="p-4 space-y-3">
                {/* Summary */}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-sm">Total Amount:</span>
                  <Badge variant="secondary" className="text-sm">
                    {message.previewData.currency === 'USD' 
                      ? formatCurrency(message.previewData.totalAmount)
                      : formatTransactionAmount(message.previewData.totalAmount, message.previewData.currency)
                    }
                  </Badge>
                </div>
              
              {/* Steps */}
              <div className="space-y-2">
                <span className="font-medium text-sm">Steps ({message.previewData.steps?.length || 0}):</span>
                {message.previewData.steps?.map((step, index) => (
                  <div key={index} className="flex items-center space-x-3 p-2 rounded-md border bg-muted/50">
                    <Avatar className="w-6 h-6">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                        {index + 1}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">
                      {step.type === 'swap' 
                        ? `Swap ${formatTransactionAmount(step.amount, step.asset)} → ${step.details?.targetAsset || 'USDC'} via NEAR Intents`
                        : step.type === 'hold'
                          ? `Hold ${formatTransactionAmount(step.amount, step.asset)} securely`
                          : `${step.type} ${formatTransactionAmount(step.amount, step.asset)} on ${step.chain}`
                      }
                    </span>
                  </div>
                ))}
              </div>
              
              {/* Estimated Time */}
              {message.previewData.estimatedTime && (
                <div className="flex items-center space-x-2 text-xs">
                  <Clock className="w-3 h-3" />
                  <span>Estimated time: {message.previewData.estimatedTime}</span>
                </div>
              )}
              
                {/* Action Buttons */}
                <div className="flex space-x-2 mt-4">
                  <Button
                    onClick={() => onExecute && onExecute()}
                    disabled={!isShadeAgentReady}
                    size="sm"
                  >
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Execute Plan
                  </Button>
                  <Button
                    onClick={() => onCancel && onCancel()}
                    variant="secondary"
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              
                {/* Shade Agent Status */}
                {shadeAgentStatus && (
                  <div className="text-xs text-muted-foreground mt-2">
                    Agent Status: {shadeAgentStatus.ready ? '🟢 Ready' : '🔴 Not Ready'} ({shadeAgentStatus.mode})
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
        
        <p className="text-xs opacity-60 mt-2">
          {timeString}
        </p>
      </div>
      
      {message.type === 'user' && (
        <div className="flex-shrink-0 w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center">
          <User className="w-4 h-4 text-white" />
        </div>
      )}
    </div>
  );
}, (prevProps, nextProps) => {
  // Custom comparison function to prevent unnecessary re-renders
  const prev = prevProps.message;
  const next = nextProps.message;
  
  return (
    prev.id === next.id &&
    prev.content === next.content &&
    prev.type === next.type &&
    prev.isLoading === next.isLoading &&
    prev.isError === next.isError &&
    prev.isSuccess === next.isSuccess &&
    prev.hasPreview === next.hasPreview &&
    prev.timestamp.getTime() === next.timestamp.getTime() &&
    prevProps.isShadeAgentReady === nextProps.isShadeAgentReady
  );
});

Message.displayName = 'Message';

// Create a completely isolated version to avoid parent re-renders
const IsolatedConversationalUI = memo(() => {
  const {accounts, accountId, isSignedIn: contextIsSignedIn } = useWalletSelector();
  const modalRef = useRef(null);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [localAccountId, setLocalAccountId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      content: "Hi! I'm your AI investment copilot. Tell me what you'd like to invest in using natural language, like 'Invest $200 into ETH, stake some in Solana, and keep the rest in stablecoins'",
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPreview, setCurrentPreview] = useState(null);
  const [isShadeAgentReady, setIsShadeAgentReady] = useState(false);
  const [currentExecutingStep, setCurrentExecutingStep] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Initialize Shade Agent on component mount
  useEffect(() => {
    const initShadeAgent = async () => {
      try {
        const result = await shadeAgent.initialize();
        if (result.success) {
          setIsShadeAgentReady(true);
          console.log('Shade Agent initialized:', result.message);
        } else {
          console.warn('Shade Agent initialization failed:', result.error);
        }
      } catch (error) {
        console.error('Shade Agent init error:', error);
      }
    };

    initShadeAgent();
  }, []);

  // Initialize wallet selector with modal
  useEffect(() => {
    const initializeWalletSelect = async () => {
      // Dynamic import meteor wallet modules
      const { setupMeteorWallet } = await import("@near-wallet-selector/meteor-wallet");
      const { setupMeteorWalletApp } = await import("@near-wallet-selector/meteor-wallet-app");
      
      const selector = await setupWalletSelector({
        network: "testnet",
        modules: [
          await setupMeteorWallet(),
          await setupEthereumWallets({ wagmiConfig: wagmiAdapter.wagmiConfig, web3Modal }),
          await setupBitteWallet(),
          await setupMeteorWalletApp({ contractId: "test.testnet" }),
          await setupHotWallet(),
          await setupLedger(),
          await setupSender(),
          await setupHereWallet(),
          await setupNearMobileWallet(),
          await setupWelldoneWallet(),
          await setupMyNearWallet(),
          await setupNearWallet(),
        ],
      });

      modalRef.current = await setupModal(selector, {
        contractId: "test.testnet",
      });

      // Listen for wallet connection events
      const subscription = selector.store.observable.subscribe((state) => {
        console.log('Wallet state changed:', state);
        
        if (state.accounts.length > 0) {
          console.log('User connected wallet:', state.accounts[0].accountId);
          
          // Update local state when user connects
          setIsSignedIn(true);
          setLocalAccountId(state.accounts[0].accountId);
          
          // Add a chat message about successful connection
          addMessage('bot', `🎉 Wallet Connected Successfully!\n\nYour wallet (${state.accounts[0].accountId}) is now connected and ready for transactions. You can now execute investment plans!`, {
            isSuccess: true
          });
        } else {
          // Update state when user disconnects
          setIsSignedIn(false);
          setLocalAccountId(null);
        }
      });

      // Store subscription for cleanup
      return () => subscription.unsubscribe();
    };

    initializeWalletSelect();
  }, []);

  // Counter for unique message IDs
  const messageIdRef = useRef(1);
  
  // Memoized callback functions to prevent unnecessary re-renders
  const addMessage = useCallback((type, content, extra = {}) => {
    const newMessage = {
      id: `msg_${messageIdRef.current++}`, // Use incremental unique IDs
      type,
      content,
      timestamp: new Date(),
      ...extra
    };
    
    // If this is a wallet success message, defer it to avoid interfering with form input
    if (extra.isSuccess && content.includes('Wallet Connected Successfully')) {
      setTimeout(() => {
        setMessages(prev => [...prev, newMessage]);
      }, 100); // Delay to allow form to maintain focus
    } else {
      setMessages(prev => [...prev, newMessage]);
    }
    
    return newMessage.id;
  }, []);

  const updateMessage = useCallback((id, updates) => {
    setMessages(prev => prev.map(msg => 
      msg.id === id ? { ...msg, ...updates } : msg
    ));
  }, []);

  const handleSubmit = useCallback(async (inputValue) => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    
    // Add user message
    const userMessageId = addMessage('user', userMessage);
    
    // Small delay to ensure user message is rendered before bot message
    await new Promise(resolve => setTimeout(resolve, 10));
    
    // Add loading message
    const loadingId = addMessage('bot', 'Analyzing your request...', { 
      isLoading: true 
    });
    
    setIsLoading(true);

    try {
      // Check if user is responding to alternative suggestions
      const lowerMessage = userMessage.toLowerCase();
      const isAlternativeResponse = 
        lowerMessage.includes('use stablecoins') ||
        lowerMessage.includes('swap assets') ||
        lowerMessage.includes('buy tokens') ||
        lowerMessage.includes('show alternative plan') ||
        lowerMessage.includes('alternative plan');

      if (isAlternativeResponse && isSignedIn) {
        // Handle alternative plan requests
        const portfolioBalance = await chainAbstraction.getPortfolioBalance();
        const realBalances = {};
        
        Object.entries(portfolioBalance).forEach(([chain, data]) => {
          if (data.balance && !data.error) {
            realBalances[data.currency] = parseFloat(data.balance);
          }
        });

        const assetAnalysis = await assetManagement.analyzeCurrentAssets(realBalances, userMessage);
        
        if (lowerMessage.includes('use stablecoins')) {
          const stablecoinPlan = assetManagement.generateStablecoinInvestmentPlan(realBalances, userMessage);
          const preview = aiParser.generateTransactionPreview({
            strategy: { objective: 'Invest using existing stablecoins', riskLevel: 'low', expectedAPY: '8-12%' },
            actions: stablecoinPlan,
            totalAmount: stablecoinPlan.reduce((sum, step) => sum + (step.amount || 0), 0),
            currency: 'USD'
          });
          
          setCurrentPreview({
            transactions: stablecoinPlan,
            totalAmount: preview.totalSteps,
            currency: 'USD',
            summary: preview.summary,
            steps: preview.steps,
            estimatedTime: preview.estimatedTime,
            risks: preview.risks,
            originalRequest: userMessage
          });

          updateMessage(loadingId, {
            content: `💰 Stablecoin Investment Plan Created!\n\nUsing your existing stablecoins for immediate investment opportunities. This plan maximizes your current assets without requiring additional purchases or swaps.`,
            isLoading: false,
            hasPreview: true,
            previewData: {
              transactions: stablecoinPlan,
              totalAmount: stablecoinPlan.reduce((sum, step) => sum + (step.amount || 0), 0),
              currency: 'USD',
              summary: preview.summary,
              steps: preview.steps,
              estimatedTime: preview.estimatedTime
            }
          });
          
          setIsLoading(false);
          return;
        } else if (lowerMessage.includes('swap assets')) {
          const swapPlan = assetManagement.generateSwapInvestmentPlan(realBalances, userMessage);
          const preview = aiParser.generateTransactionPreview({
            strategy: { objective: 'Convert existing assets for optimal investment', riskLevel: 'medium', expectedAPY: '10-15%' },
            actions: swapPlan,
            totalAmount: Object.values(realBalances).reduce((sum, amount) => sum + amount, 0),
            currency: 'USD'
          });
          
          setCurrentPreview({
            transactions: swapPlan,
            totalAmount: preview.totalSteps,
            currency: 'USD',
            summary: preview.summary,
            steps: preview.steps,
            estimatedTime: preview.estimatedTime,
            risks: preview.risks,
            originalRequest: userMessage
          });

          updateMessage(loadingId, {
            content: `🔄 Asset Swap Investment Plan Created!\n\nConverting your existing assets into optimal investment positions. This includes NEAR Intents swaps for the best rates.`,
            isLoading: false,
            hasPreview: true,
            previewData: {
              transactions: swapPlan,
              totalAmount: swapPlan.reduce((sum, step) => sum + (step.amount || 0), 0),
              currency: 'USD',
              summary: preview.summary,
              steps: preview.steps,
              estimatedTime: preview.estimatedTime
            }
          });
          
          setIsLoading(false);
          return;
        } else if (lowerMessage.includes('buy tokens')) {
          updateMessage(loadingId, {
            content: `🛒 Token Purchase Options\n\nHere are the best ways to buy the tokens you need:\n\n**Recommended Fiat On-Ramps:**\n• [Moonpay](https://buy.moonpay.com) - Global, supports 100+ countries\n• [Transak](https://global.transak.com) - Low fees, bank transfers\n• [Ramp](https://app.ramp.network) - Fast, credit card purchases\n\n**What to buy:**\n• USDC/USDT - For stable DeFi investments\n• NEAR - For staking and ecosystem access\n• ETH - For Ethereum DeFi opportunities\n\n💡 **Tip**: Start with USDC for the most flexibility in DeFi investments!\n\nOnce you've purchased tokens, come back and say "I have tokens now" to create your investment plan.`,
            isLoading: false
          });
          
          setIsLoading(false);
          return;
        }
      }

      // Parse the user's request
      const parseResult = await aiParser.parseInvestmentCommand(userMessage);
      
      updateMessage(loadingId, { 
        content: 'Creating transaction plan...', 
        isLoading: true 
      });

      if (parseResult.success) {
        // Parse the JSON response from Gemini
        let parsedData;
        try {
          parsedData = typeof parseResult.data === 'string' ? JSON.parse(parseResult.data) : parseResult.data;
          console.log('Bakari, the current parsedData', parsedData);
        } catch (e) {
          // Use fallback parsing if JSON parse fails
          parsedData = parseResult.fallback || aiParser.createFallbackParsing(userMessage);
        }
        
        const { actions, totalAmount, currency } = parsedData;
        
        // Generate transaction preview
        const preview = aiParser.generateTransactionPreview(parsedData);
        console.log('Bakari preview', preview);
        
        // Show preview as a chat message
        const previewData = {
          transactions: actions,
          totalAmount,
          currency,
          summary: preview.summary,
          steps: preview.steps,
          estimatedTime: preview.estimatedTime,
          risks: preview.risks,
          originalRequest: userMessage
        };
        
        setCurrentPreview(previewData);

        updateMessage(loadingId, { 
          content: `I've created a transaction plan based on your request. Please review the details below and click Execute when ready.`,
          isLoading: false,
          hasPreview: true,
          previewData: previewData
        });
      } else {
        // Check if there's fallback data to use
        if (parseResult.fallback) {
          const preview = aiParser.generateTransactionPreview(parseResult.fallback);
          
          const previewData = {
            transactions: parseResult.fallback.actions,
            totalAmount: parseResult.fallback.totalAmount,
            currency: parseResult.fallback.currency,
            summary: preview.summary,
            steps: preview.steps,
            estimatedTime: preview.estimatedTime,
            risks: preview.risks,
            originalRequest: userMessage
          };
          
          setCurrentPreview(previewData);

          updateMessage(loadingId, { 
            content: `I've created a basic transaction plan based on your request. Please review the details below and click Execute when ready.`,
            isLoading: false,
            hasPreview: true,
            previewData: previewData
          });
        } else {
          updateMessage(loadingId, { 
            content: `I couldn't understand that request. ${parseResult.error}. Please try rephrasing your investment goal.`,
            isLoading: false,
            isError: true
          });
        }
      }

    } catch (error) {
      console.error('Error processing request:', error);
      updateMessage(loadingId, { 
        content: 'Sorry, there was an error processing your request. Please try again.',
        isLoading: false,
        isError: true
      });
    } finally {
      setIsLoading(false);
    }
  }, [addMessage, updateMessage, isLoading]);

  const handleExecute = useCallback(async () => {
    if (!currentPreview || !isShadeAgentReady) return;

    // Check if wallet is connected
    if (!isSignedIn || !localAccountId) {
      addMessage('bot', `🔐 Wallet Connection Required\n\nTo execute your investment plan, please connect your wallet first. This ensures secure transaction signing and portfolio management.\n\nClick the "Connect Wallet" button in the top-right corner to get started! 🚀`, {
        isLoading: false
      });
      
      console.log('Attempting to show modal', modalRef.current);
      // Show wallet connection modal
      if (modalRef.current) {
        modalRef.current.show();
      }
      
      toast.error('Please connect your wallet to execute transactions');
      return;
    }
    
    const steps = currentPreview.transactions || currentPreview.steps || [];
    const totalSteps = steps.length;

    // Check wallet balances and adapt plan
    const walletCheckId = addMessage('bot', `🔍 Checking your wallet balances to optimize the investment plan...`, { 
      isLoading: true 
    });

    try {
      // Get actual wallet balances from the portfolio API
      const portfolioUrl = `http://localhost:3003/api/portfolio?walletAccountId=${encodeURIComponent(localAccountId)}`;
      const frontendCallId = Date.now();
      console.log(`Frontend [${frontendCallId}]: Calling portfolio API:`, portfolioUrl);
      console.log(`Frontend [${frontendCallId}]: Using wallet account ID:`, localAccountId);
      console.log(`Frontend [${frontendCallId}]: Timestamp:`, new Date().toISOString());
      
      const portfolioResponse = await fetch(portfolioUrl);
      let realBalances = {};
      let portfolioData = null;
      
      if (portfolioResponse.ok) {
        portfolioData = await portfolioResponse.json();
        console.log(`Frontend [${frontendCallId}]: Portfolio API response:`, portfolioData);
        
        // Convert portfolio response to balance format
        if (portfolioData.wallets && Array.isArray(portfolioData.wallets)) {
          portfolioData.wallets.forEach(wallet => {
            if (wallet.currency && wallet.balance && !wallet.error) {
              realBalances[wallet.currency] = parseFloat(wallet.balance);
            }
          });
        }
      } else {
        console.warn('Portfolio API call failed, falling back to chain abstraction');
        // Fallback to existing chain abstraction method
        const portfolioBalance = await chainAbstraction.getPortfolioBalance();
        
        Object.entries(portfolioBalance).forEach(([chain, data]) => {
          if (data.balance && !data.error) {
            realBalances[data.currency] = parseFloat(data.balance);
          }
        });
      }

      console.log('Real wallet balances:', realBalances);

      // Calculate total required funds for the investment plan
      let totalRequired = 0;
      const requiredAssets = {};
      
      steps.forEach(step => {
        if (step.amount && step.asset) {
          const amount = parseFloat(step.amount) || 0;
          if (amount > 0) {
            requiredAssets[step.asset] = (requiredAssets[step.asset] || 0) + amount;
            
            // Convert to USD for total calculation (simplified)
            if (step.asset === 'USD' || step.asset === 'USDC' || step.asset === 'USDT') {
              totalRequired += amount;
            } else {
              // For other assets, use a rough conversion or treat as significant amount
              totalRequired += amount * 10; // Rough estimate
            }
          }
        }
      });

      console.log('Required assets:', requiredAssets);
      console.log('Total required (estimated USD):', totalRequired);

      // Check if we have sufficient balances for each required asset
      let hasInsufficientFunds = false;
      const insufficientAssets = [];
      
      Object.entries(requiredAssets).forEach(([asset, required]) => {
        const available = realBalances[asset] || 0;
        if (available < required) {
          hasInsufficientFunds = true;
          insufficientAssets.push({
            asset,
            required,
            available,
            shortfall: required - available
          });
        }
      });

      if (hasInsufficientFunds) {
        // Show detailed insufficient funds message
        const insufficientText = insufficientAssets.map(item => 
          `• ${item.asset}: Need ${item.required}, have ${item.available} (short ${item.shortfall.toFixed(6)})`
        ).join('\n');
        
        const totalAvailableUSD = portfolioData ? portfolioData.totalBalanceUSD : 0;
        
        updateMessage(walletCheckId, {
          content: `❌ Insufficient Funds Detected\n\nYour current wallet balance is insufficient for this investment plan:\n\n**Current Portfolio:**\n• Total Value: $${totalAvailableUSD.toFixed(2)} USD\n• NEAR Balance: ${realBalances.NEAR || 0} NEAR\n\n**Required Assets:**\n${insufficientText}\n\n🛒 **Options:**\n• Reduce investment amounts\n• Buy more tokens through fiat on-ramps\n• Use alternative investment strategy\n• Swap existing assets\n\nWould you like me to create an alternative plan with your current balance?`,
          isLoading: false,
          isError: true
        });
        return;
      } else {
        // Check if we actually have meaningful balances
        const totalBalance = Object.values(realBalances).reduce((sum, bal) => sum + (bal || 0), 0);
        const totalBalanceUSD = portfolioData ? portfolioData.totalBalanceUSD : 0;
        
        if (totalBalance > 0) {
          updateMessage(walletCheckId, {
            content: `✅ Wallet Balance Check Complete!\n\nYour connected wallet has sufficient funds for this investment plan:\n\n**Portfolio Summary:**\n• Total Value: $${totalBalanceUSD.toFixed(2)} USD\n• NEAR Balance: ${realBalances.NEAR || 0} NEAR\n• Other Assets: ${Object.keys(realBalances).filter(k => k !== 'NEAR').length} currencies\n\n🚀 Your plan is fully executable with your current assets!`,
            isLoading: false,
            isSuccess: true
          });
        } else {
          updateMessage(walletCheckId, {
            content: `⚠️ Low Balance Warning\n\nYour wallet appears to have very low or zero balances. This investment plan may not be executable.\n\n🛒 **Recommendations:**\n• Purchase tokens using fiat on-ramps\n• Transfer funds from another wallet\n• Reduce investment amounts\n\nProceed with caution.`,
            isLoading: false
          });
        }
      }
    } catch (error) {
      console.error('Wallet balance check failed:', error);
      updateMessage(walletCheckId, {
        content: `⚠️ Could not verify wallet balances. Proceeding with original plan...`,
        isLoading: false
      });
    }

    // Add small delay before starting execution
    await new Promise(resolve => setTimeout(resolve, 500));

    // Initial execution message
    const executionId = addMessage('bot', `🚀 Starting execution of ${totalSteps} steps via NEAR Shade Agent...`, { 
      isLoading: true 
    });

    try {
      let completedSteps = 0;
      let failedSteps = 0;

      // Execute steps one by one with Shade Agent
      const result = await shadeAgent.executeStepsWithConfirmation(
        steps,
        // onStepStart callback
        async (step, stepIndex, totalSteps) => {
        console.log(steps, 'Bakari steps');
          // Handle balance warnings
          if (step.type === 'balance_warning') {
            const warningMessages = step.warnings.map(w => `⚠️ ${w.message}`).join('\n');
            addMessage('bot', `🔍 Balance Check Complete:\n\n${warningMessages}\n\n📝 Investment plan has been automatically refined based on your available balances.`, {
              isLoading: false
            });
            return;
          }

          setCurrentExecutingStep(stepIndex);
          
          const stepMessage = step.wasAdjusted 
            ? `🔄 Step ${stepIndex + 1}/${totalSteps}: ${step.description || `${step.type} ${step.amount} ${step.asset}`} (Adjusted from ${formatTransactionAmount(step.originalAmount, step.asset)})`
            : `🔄 Step ${stepIndex + 1}/${totalSteps}: ${step.description || `${step.type} ${step.amount} ${step.asset}`}`;
          
          updateMessage(executionId, {
            content: `${stepMessage}\n\nPrompting Shade Agent...`,
            isLoading: true
          });

          // Add a step-specific message
          addMessage('bot', `💬 Shade Agent Prompt: "${shadeAgent.generateStepPrompt(step, stepIndex, totalSteps)}"`, {
            isLoading: false
          });
        },
        // onStepComplete callback
        async (step, stepIndex, result) => {
          completedSteps++;
          
          const successMessage = `✅ Step ${stepIndex + 1} completed successfully!`;
          addMessage('bot', `${successMessage}\nTx Hash: ${result.txHash}\nGas Used: ${result.gasUsed || 'N/A'}\n\n${result.shadeResponse || ''}`, {
            isSuccess: true
          });

          // Update main execution message
          updateMessage(executionId, {
            content: `🚀 Executing via Shade Agent... (${completedSteps}/${totalSteps} completed)`,
            isLoading: stepIndex < totalSteps - 1
          });
        },
        // onStepError callback
        async (step, stepIndex, result) => {
          failedSteps++;
          
          const errorMessage = `❌ Step ${stepIndex + 1} failed: ${result.error}`;
          addMessage('bot', `${errorMessage}\n\n${result.shadeResponse || 'No additional details available.'}`, {
            isError: true
          });

          // Update main execution message
          updateMessage(executionId, {
            content: `🚀 Executing via Shade Agent... (${completedSteps}/${totalSteps} completed, ${failedSteps} failed)`,
            isLoading: stepIndex < totalSteps - 1
          });
        },
        null, // contractId parameter (not used)
        localAccountId // Pass the connected wallet account ID
      );

      // Final execution result
      if (result.success) {
        const balanceAdjustment = result.wasRefined 
          ? `\n\n📊 Plan Refinement: Original ${result.originalStepCount} steps adjusted to ${result.executedStepCount} steps based on available balances.`
          : '';
          
        const successContent = result.failed > 0 
          ? `🎉 All ${result.executedStepCount} steps executed successfully via NEAR Shade Agent!\n\n✅ Completed: ${result.completed}${result.failed > 0 ? `\n❌ Failed: ${result.failed}` : ''}${balanceAdjustment}\n\nYour investment portfolio has been updated according to the profit optimization strategy.`
          : `🎉 All ${result.executedStepCount} steps executed successfully via NEAR Shade Agent!\n\n✅ Completed: ${result.completed}${balanceAdjustment}\n\nYour investment portfolio has been updated according to the profit optimization strategy.`;
          
        updateMessage(executionId, { 
          content: successContent,
          isLoading: false,
          isSuccess: true
        });
        
        toast.success(`Portfolio updated! ${formatTransactionAmount(result.completed)}/${formatTransactionAmount(result.executedStepCount)} steps completed.`);
        setCurrentPreview(null);
      } else {
        const balanceAdjustment = result.wasRefined 
          ? `\n\n📊 Plan was refined based on available balances (${result.originalStepCount} → ${result.executedStepCount} steps).`
          : '';
          
        const failureContent = `⚠️ Execution completed with some issues:\n\n✅ Successful: ${result.completed}${result.failed > 0 ? `\n❌ Failed: ${result.failed}` : ''}${balanceAdjustment}\n\nPlease check individual step results above for details.`;
        
        updateMessage(executionId, { 
          content: failureContent,
          isLoading: false,
          isError: result.failed > result.completed
        });
        
        if (result.completed > 0) {
          toast.success(`Partial success: ${formatTransactionAmount(result.completed)}/${formatTransactionAmount(result.executedStepCount)} steps completed.`);
        } else {
          toast.error('All transaction steps failed.');
        }
      }

    } catch (error) {
      console.error('Shade Agent execution error:', error);
      updateMessage(executionId, { 
        content: `❌ Shade Agent execution failed: ${error.message}\n\nPlease try again or check your connection to NEAR Shade Agent.`,
        isLoading: false,
        isError: true
      });
      toast.error('Shade Agent execution failed');
    } finally {
      setCurrentExecutingStep(null);
    }
  }, [currentPreview, isShadeAgentReady, addMessage, updateMessage, isSignedIn, localAccountId]);

  const handleCancel = useCallback(() => {
    setCurrentPreview(null);
    addMessage('bot', 'Transaction cancelled. Feel free to make another request!');
  }, [addMessage]);

  const handlePreviewUpdate = useCallback((updatedPreview) => {
    setCurrentPreview(updatedPreview);
  }, []);

  // Memoize the rendered messages list to prevent unnecessary re-renders
  const messagesList = useMemo(() => 
    messages.map((message) => (
      <Message 
        key={message.id} 
        message={message} 
        onExecute={handleExecute}
        onCancel={handleCancel}
        isShadeAgentReady={isShadeAgentReady}
        shadeAgentStatus={{
          ready: isShadeAgentReady,
          currentStep: currentExecutingStep,
          mode: shadeAgent.getStatus().mode
        }}
      />
    )),
    [messages, handleExecute, handleCancel, isShadeAgentReady, currentExecutingStep]
  );

  return (
    <Card className="h-[600px]">
      <CardContent className="flex flex-col h-full p-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messagesList}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t p-4 bg-muted/20">
          <ControlledForm handleSubmit={handleSubmit} />
        </div>
      </CardContent>
    </Card>
  );
});
IsolatedConversationalUI.displayName = 'IsolatedConversationalUI';

export default IsolatedConversationalUI;