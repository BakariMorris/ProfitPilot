/**
 * Asset Management Service
 * Handles token buying, swapping, and alternative plan generation
 */

export class AssetManagementService {
  constructor() {
    this.supportedFiatProviders = ['Moonpay', 'Transak', 'Ramp'];
    this.supportedSwapProtocols = ['NEAR Intents', 'Ref Finance', '1inch'];
  }

  /**
   * Analyze user's current assets and suggest alternatives
   */
  async analyzeCurrentAssets(currentBalances, originalGoal) {
    try {
      const availableAssets = Object.keys(currentBalances).filter(asset => currentBalances[asset] > 0);
      const totalValue = this.calculateTotalValue(currentBalances);
      
      const alternatives = [];
      
      // If user has stablecoins, suggest direct investing
      const stablecoins = ['USDC', 'USDT', 'DAI'].filter(asset => currentBalances[asset] > 10);
      if (stablecoins.length > 0) {
        alternatives.push({
          type: 'direct_invest',
          title: 'Use Your Stablecoins',
          description: `You have ${stablecoins.map(s => `${currentBalances[s].toFixed(2)} ${s}`).join(', ')}. These can be used directly for DeFi investments.`,
          actions: this.generateStablecoinInvestmentPlan(currentBalances, originalGoal)
        });
      }
      
      // If user has major assets, suggest swapping
      const majorAssets = ['ETH', 'BTC', 'NEAR', 'SOL'].filter(asset => currentBalances[asset] > 0);
      if (majorAssets.length > 0) {
        alternatives.push({
          type: 'swap_invest',
          title: 'Swap Your Assets',
          description: `Convert your ${majorAssets.join(', ')} into assets needed for your investment strategy.`,
          actions: this.generateSwapInvestmentPlan(currentBalances, originalGoal)
        });
      }
      
      // Always suggest buying tokens
      alternatives.push({
        type: 'buy_tokens',
        title: 'Purchase Required Tokens',
        description: 'Buy the exact tokens you need using fiat currency (USD, EUR, etc.)',
        actions: this.generateBuyTokensPlan(originalGoal)
      });
      
      return {
        success: true,
        currentValue: totalValue,
        availableAssets,
        alternatives,
        recommendation: this.selectBestAlternative(alternatives, totalValue)
      };
    } catch (error) {
      console.error('Asset analysis failed:', error);
      return {
        success: false,
        error: error.message,
        alternatives: []
      };
    }
  }

  /**
   * Generate investment plan using existing stablecoins
   */
  generateStablecoinInvestmentPlan(balances, originalGoal) {
    const availableStables = ['USDC', 'USDT', 'DAI']
      .map(asset => ({ asset, amount: balances[asset] || 0 }))
      .filter(item => item.amount > 0);
    
    const totalStables = availableStables.reduce((sum, item) => sum + item.amount, 0);
    
    if (totalStables < 10) return [];
    
    // Create a balanced plan based on available stablecoins
    const plan = [];
    const remaining = totalStables * 0.95; // Leave 5% for fees
    
    // High-yield staking (40%)
    if (remaining > 20) {
      plan.push({
        type: 'stake',
        asset: 'NEAR',
        amount: remaining * 0.4,
        chain: 'near',
        description: 'Buy and stake NEAR tokens',
        expectedYield: '10-12%',
        profitReason: 'NEAR staking provides consistent high yields'
      });
    }
    
    // Yield farming (35%)
    if (remaining > 15) {
      plan.push({
        type: 'yield_farm',
        asset: 'USDC',
        amount: remaining * 0.35,
        chain: 'near',
        description: 'USDC yield farming',
        expectedYield: '8-15%',
        profitReason: 'Stable yield with lower risk'
      });
    }
    
    // Emergency fund (25%)
    plan.push({
      type: 'hold',
      asset: 'USDC',
      amount: remaining * 0.25,
      chain: null,
      description: 'Hold USDC as emergency fund',
      expectedYield: '0%',
      profitReason: 'Liquidity for opportunities'
    });
    
    return plan;
  }

  /**
   * Generate investment plan that includes swapping assets
   */
  generateSwapInvestmentPlan(balances, originalGoal) {
    const plan = [];
    const majorAssets = [
      { asset: 'ETH', amount: balances['ETH'] || 0, value: (balances['ETH'] || 0) * 2000 },
      { asset: 'BTC', amount: balances['BTC'] || 0, value: (balances['BTC'] || 0) * 35000 },
      { asset: 'NEAR', amount: balances['NEAR'] || 0, value: (balances['NEAR'] || 0) * 2.5 },
      { asset: 'SOL', amount: balances['SOL'] || 0, value: (balances['SOL'] || 0) * 100 }
    ].filter(item => item.value > 10);
    
    if (majorAssets.length === 0) return [];
    
    const totalValue = majorAssets.reduce((sum, item) => sum + item.value, 0);
    
    // Swap largest holdings to USDC for flexibility
    const largestHolding = majorAssets.sort((a, b) => b.value - a.value)[0];
    
    if (largestHolding.value > 50) {
      // Swap half to USDC
      plan.push({
        type: 'swap',
        asset: largestHolding.asset,
        amount: largestHolding.amount * 0.5,
        chain: 'near',
        description: `Swap ${largestHolding.asset} to USDC`,
        details: { targetAsset: 'USDC' },
        expectedYield: '0%',
        profitReason: 'Convert to stable asset for DeFi opportunities'
      });
      
      // Then invest the USDC
      const usdcAmount = largestHolding.value * 0.5;
      plan.push({
        type: 'yield_farm',
        asset: 'USDC',
        amount: usdcAmount,
        chain: 'near',
        description: 'USDC yield farming',
        expectedYield: '8-15%',
        profitReason: 'Generate passive income from swapped assets'
      });
    }
    
    return plan;
  }

  /**
   * Generate plan that includes buying required tokens
   */
  generateBuyTokensPlan(originalGoal) {
    // This would analyze the original goal and create buy orders
    return [
      {
        type: 'buy_fiat',
        asset: 'USDC',
        amount: 100,
        chain: 'near',
        description: 'Buy USDC with fiat currency',
        provider: 'Moonpay',
        expectedYield: '0%',
        profitReason: 'Acquire base assets for investment strategy'
      }
    ];
  }

  /**
   * Calculate total portfolio value in USD
   */
  calculateTotalValue(balances) {
    const prices = {
      'NEAR': 2.5,
      'USDC': 1,
      'USDT': 1,
      'DAI': 1,
      'ETH': 2000,
      'BTC': 35000,
      'SOL': 100,
      'USD': 1
    };
    
    return Object.entries(balances).reduce((total, [asset, amount]) => {
      return total + (amount * (prices[asset] || 1));
    }, 0);
  }

  /**
   * Select the best alternative based on user's situation
   */
  selectBestAlternative(alternatives, totalValue) {
    if (totalValue > 100) {
      // User has significant assets, suggest swapping
      return alternatives.find(alt => alt.type === 'swap_invest') || alternatives[0];
    } else if (totalValue > 20) {
      // User has some stablecoins, suggest direct investing
      return alternatives.find(alt => alt.type === 'direct_invest') || alternatives[0];
    } else {
      // User has little/no assets, suggest buying
      return alternatives.find(alt => alt.type === 'buy_tokens') || alternatives[0];
    }
  }

  /**
   * Generate fiat purchase links
   */
  generateBuyLinks(asset, amount, userAddress) {
    const providers = {
      moonpay: `https://buy.moonpay.com?apiKey=YOUR_API_KEY&currencyCode=${asset}&walletAddress=${userAddress}&baseCurrencyAmount=${amount}`,
      transak: `https://global.transak.com?apiKey=YOUR_API_KEY&cryptoCurrencyCode=${asset}&walletAddress=${userAddress}&fiatAmount=${amount}`,
      ramp: `https://app.ramp.network?hostApiKey=YOUR_API_KEY&swapAsset=${asset}&userAddress=${userAddress}&fiatValue=${amount}`
    };
    
    return providers;
  }

  /**
   * Check if asset swap is possible via NEAR Intents
   */
  canSwapAsset(fromAsset, toAsset, amount) {
    const supportedAssets = ['NEAR', 'USDC', 'USDT', 'ETH', 'BTC', 'SOL'];
    return supportedAssets.includes(fromAsset) && supportedAssets.includes(toAsset) && amount > 0;
  }

  /**
   * Generate swap recommendations
   */
  generateSwapRecommendations(currentBalances, targetAssets) {
    const recommendations = [];
    
    for (const targetAsset of targetAssets) {
      const targetAmount = targetAsset.amount;
      const currentAmount = currentBalances[targetAsset.asset] || 0;
      
      if (currentAmount < targetAmount) {
        const deficit = targetAmount - currentAmount;
        
        // Find assets that can be swapped
        const swappableAssets = Object.entries(currentBalances)
          .filter(([asset, amount]) => 
            asset !== targetAsset.asset && 
            amount > 0 && 
            this.canSwapAsset(asset, targetAsset.asset, amount)
          );
        
        if (swappableAssets.length > 0) {
          const [sourceAsset, sourceAmount] = swappableAssets[0];
          recommendations.push({
            type: 'swap',
            from: sourceAsset,
            to: targetAsset.asset,
            amount: Math.min(sourceAmount, deficit),
            reason: `Convert ${sourceAsset} to meet ${targetAsset.asset} requirement`
          });
        }
      }
    }
    
    return recommendations;
  }
}

export const assetManagement = new AssetManagementService();