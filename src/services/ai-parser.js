import { GoogleGenAI } from '@google/genai';

const genai = new GoogleGenAI({ 
  apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY 
});

export class AIInvestmentParser {
  async parseInvestmentCommand(userInput) {
    const prompt = `
You are an expert DeFi investment strategist. Analyze the user's investment request and create an optimized portfolio strategy that maximizes profit potential while managing risk across multiple chains. Return the response as JSON with no extra formatting whatsoever.


CRITICAL REQUIREMENTS:
1. Return ONLY valid JSON with no markdown formatting, code blocks, or extra text
2. Optimize for maximum yield and profit potential
3. Consider current market conditions and opportunities
4. Implement proper risk diversification
5. Utilize cross-chain opportunities for better yields
6. If user needs to liquidate coins into fiat currency, include that as a step in their profit plan

JSON Structure Required:
{
  "strategy": {
    "objective": "Profit maximization strategy description",
    "riskLevel": "low" | "medium" | "high",
    "expectedAPY": "estimated annual percentage yield",
    "timeHorizon": "short" | "medium" | "long"
  },
  "actions": [
    {
      "priority": 1-10,
      "type": "invest" | "stake" | "yield_farm" | "liquidity_provide" | "swap" | "hold",
      "asset": "ETH" | "SOL" | "USDC" | "BTC" | "NEAR" | etc,
      "amount": number,
      "amountType": "fixed" | "percentage",
      "chain": "ethereum" | "solana" | "near" | "polygon" | "arbitrum" | "optimism" | null (use null for hold transactions),
      "note": "For hold transactions, set chain to null - holdings are chain-agnostic",
      "profitReason": "Why this action maximizes profit",
      "expectedYield": "estimated APY or profit potential",
      "details": {
        "protocol": "specific protocol name (for staking/yield farming)",
        "stakingProtocol": string (for staking),
        "liquidityPair": string (for LP providing),
        "targetAsset": string (for swaps),
        "duration": string (lock period if any),
        "compound": boolean (auto-compound rewards)
      }
    }
  ],
  "totalAmount": number,
  "currency": "USD" | "ETH" | etc,
  "allocation": {
    "stablecoins": "percentage for stability",
    "majorAssets": "percentage in ETH/BTC",
    "altcoins": "percentage in high-growth assets",
    "defi": "percentage in DeFi protocols"
  },
  "riskMitigation": [
    "risk management strategies implemented"
  ],
  "profitOptimizations": [
    "specific profit maximization tactics used"
  ]
}

PROFIT OPTIMIZATION GUIDELINES:
- Prioritize high-yield staking opportunities (8-20% APY)
- Consider liquid staking for flexibility (Lido, Rocket Pool)
- Utilize yield farming in established protocols (Aave, Compound, Curve)
- Cross-chain arbitrage opportunities
- DeFi lending with overcollateralization
- Liquidity provision in high-volume pairs
- Auto-compounding strategies
- Dollar-cost averaging for volatile assets

RISK MANAGEMENT:
- Diversify across chains to avoid single point of failure
- Balance between stable yields and growth opportunities
- Include stablecoins for capital preservation
- Consider impermanent loss for LP positions
- Use proven protocols with strong track records

User Investment Request: "${userInput}"

EXAMPLES:

Input: "Invest $1000 to maximize yield"
Output: {
  "strategy": {
    "objective": "Maximize yield through diversified DeFi strategies across multiple chains",
    "riskLevel": "medium", 
    "expectedAPY": "12-18%",
    "timeHorizon": "medium"
  },
  "actions": [
    {"priority": 1, "type": "stake", "asset": "ETH", "amount": 300, "amountType": "fixed", "chain": "ethereum", "profitReason": "Liquid staking provides 4-6% APY with liquidity", "expectedYield": "5%", "details": {"stakingProtocol": "Lido", "compound": true}},
    {"priority": 2, "type": "yield_farm", "asset": "USDC", "amount": 250, "amountType": "fixed", "chain": "polygon", "profitReason": "AAVE lending offers 8-12% APY on stablecoins", "expectedYield": "10%", "details": {"protocol": "Aave", "compound": true}},
    {"priority": 3, "type": "liquidity_provide", "asset": "SOL", "amount": 200, "amountType": "fixed", "chain": "solana", "profitReason": "High volume SOL/USDC pair offers LP rewards", "expectedYield": "15%", "details": {"liquidityPair": "SOL/USDC", "protocol": "Raydium"}},
    {"priority": 4, "type": "stake", "asset": "NEAR", "amount": 150, "amountType": "fixed", "chain": "near", "profitReason": "NEAR staking offers 10-12% rewards", "expectedYield": "11%", "details": {"stakingProtocol": "Native", "compound": false}},
    {"priority": 5, "type": "hold", "asset": "USDC", "amount": 100, "amountType": "fixed", "chain": null, "profitReason": "Emergency fund for opportunities", "expectedYield": "0%", "details": {}}

Input: "Swap 50 NEAR to ETH"
Output: {
  "strategy": {
    "objective": "Convert NEAR tokens to ETH for portfolio rebalancing",
    "riskLevel": "low",
    "expectedAPY": "0%",
    "timeHorizon": "short"
  },
  "actions": [
    {"priority": 1, "type": "swap", "asset": "NEAR", "amount": 50, "amountType": "fixed", "chain": "near", "profitReason": "Cross-chain swap using NEAR Intents for best rates", "expectedYield": "0%", "details": {"targetAsset": "ETH", "protocol": "NEAR Intents"}}
  ],
  "totalAmount": 50,
  "currency": "NEAR",
  "allocation": {"majorAssets": "100%"},
  "riskMitigation": ["Using established cross-chain bridge"],
  "profitOptimizations": ["Optimal routing through NEAR Intents"]
}

Input: "Convert $500 USDC to NEAR tokens"
Output: {
  "strategy": {
    "objective": "Convert USDC to NEAR tokens for ecosystem participation",
    "riskLevel": "medium",
    "expectedAPY": "0%",
    "timeHorizon": "short"
  },
  "actions": [
    {"priority": 1, "type": "swap", "asset": "USDC", "amount": 500, "amountType": "fixed", "chain": "near", "profitReason": "Access NEAR ecosystem opportunities", "expectedYield": "0%", "details": {"targetAsset": "NEAR", "protocol": "NEAR Intents"}}
  ],
  "totalAmount": 500,
  "currency": "USD",
  "allocation": {"altcoins": "100%"},
  "riskMitigation": ["Diversifying into NEAR ecosystem"],
  "profitOptimizations": ["Using NEAR Intents for optimal swap rates"]
}`;

    try {
      const response = await genai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: prompt
      });

      const ai_response = response.text;
      console.log('Bakari response', response)
      console.log('Bakari res', ai_response);
      return {
        success: true,
        data: ai_response
      };
    } catch (error) {
      console.error('AI parsing error:', error);
      return {
        success: false,
        error: 'Failed to parse investment command',
        fallback: this.createFallbackParsing(userInput)
      };
    }
  }

  createFallbackParsing(userInput) {
    const amount = userInput.match(/\$(\d+)/)?.[1] || '100';
    const hasETH = userInput.toLowerCase().includes('eth');
    const hasStake = userInput.toLowerCase().includes('stake');
    const hasStable = userInput.toLowerCase().includes('stable');

    return {
      actions: [
        ...(hasETH ? [{
          type: "invest",
          asset: "ETH",
          amount: parseFloat(amount) * 0.5,
          amountType: "fixed",
          chain: "ethereum"
        }] : []),
        ...(hasStake ? [{
          type: "stake",
          asset: "SOL",
          amount: parseFloat(amount) * 0.3,
          amountType: "fixed",
          chain: "solana"
        }] : []),
        ...(hasStable ? [{
          type: "hold",
          asset: "USDC",
          amount: parseFloat(amount) * 0.2,
          amountType: "fixed",
          chain: null
        }] : [])
      ],
      totalAmount: parseFloat(amount),
      currency: "USD",
      priority: "balanced"
    };
  }

  generateTransactionPreview(parsedCommand) {
    const { strategy, actions, totalAmount, currency, allocation, riskMitigation, profitOptimizations } = parsedCommand;
    
    // Sort actions by priority
    const sortedActions = actions.sort((a, b) => (a.priority || 999) - (b.priority || 999));
    
    return {
      summary: strategy ? 
        `${strategy.objective} - Target APY: ${strategy.expectedAPY}` : 
        `Investment plan for ${totalAmount} ${currency}`,
      strategy: strategy || {
        objective: `Investment strategy for ${totalAmount} ${currency}`,
        riskLevel: "medium",
        expectedAPY: "8-12%",
        timeHorizon: "medium"
      },
      steps: sortedActions.map((action, index) => ({
        id: index + 1,
        priority: action.priority || index + 1,
        description: this.generateStepDescription(action),
        profitReason: action.profitReason || "Investment diversification",
        expectedYield: action.expectedYield || "Variable",
        estimatedGas: this.estimateGasCost(action.chain),
        chain: action.chain,
        asset: action.asset,
        amount: action.amount,
        type: action.type,
        details: action.details || {}
      })),
      totalSteps: actions.length,
      estimatedTime: actions.length * 45 + 90, // More time for complex DeFi operations
      allocation: allocation || {
        stablecoins: "30%",
        majorAssets: "40%", 
        altcoins: "20%",
        defi: "10%"
      },
      riskMitigation: riskMitigation || ["Basic diversification"],
      profitOptimizations: profitOptimizations || ["Standard investment approach"],
      risks: this.assessEnhancedRisks(actions, strategy),
      expectedAPY: strategy?.expectedAPY || "8-12%"
    };
  }

  generateStepDescription(action) {
    const protocol = action.details?.protocol || action.details?.stakingProtocol;
    const protocolText = protocol ? ` via ${protocol}` : '';
    
    switch (action.type) {
      case 'invest':
        return `Buy ${action.amount} ${action.currency || 'USD'} worth of ${action.asset} on ${action.chain}${protocolText}`;
      case 'stake':
        return `Stake ${action.amount} ${action.asset} on ${action.chain}${protocolText} (Expected: ${action.expectedYield || 'Variable'} APY)`;
      case 'yield_farm':
        return `Deposit ${action.amount} ${action.asset} for yield farming on ${action.chain}${protocolText} (Target: ${action.expectedYield || 'Variable'} APY)`;
      case 'liquidity_provide':
        return `Provide liquidity for ${action.details?.liquidityPair || `${action.asset}/USDC`} on ${action.chain}${protocolText} (Expected: ${action.expectedYield || 'Variable'} APY)`;
      case 'hold':
        return `Hold ${action.amount} ${action.asset} for ${action.profitReason || 'strategic purposes'}`;
      case 'swap':
        return `Swap ${action.amount} ${action.asset} to ${action.details?.targetAsset} on ${action.chain} (${action.profitReason || 'portfolio rebalancing'})`;
      default:
        return `Execute ${action.type} with ${action.amount} ${action.asset} on ${action.chain}${protocolText}`;
    }
  }

  estimateGasCost(chain) {
    const baseCosts = {
      ethereum: 0.002,
      solana: 0.001,
      near: 0.0001,
      polygon: 0.001
    };
    return baseCosts[chain] || 0.001;
  }

  assessEnhancedRisks(actions, strategy) {
    const risks = [];
    
    // Liquidity risks
    const stakingActions = actions.filter(a => ['stake', 'yield_farm', 'liquidity_provide'].includes(a.type));
    if (stakingActions.length > 0) {
      risks.push({
        type: 'liquidity',
        level: stakingActions.length > 2 ? 'high' : 'medium',
        description: `${stakingActions.length} actions involve locking funds with potential unbonding periods`
      });
    }

    // Impermanent loss risk for LP positions
    const lpActions = actions.filter(a => a.type === 'liquidity_provide');
    if (lpActions.length > 0) {
      risks.push({
        type: 'impermanent_loss',
        level: 'medium',
        description: 'Liquidity provision may result in impermanent loss during high volatility'
      });
    }

    // Smart contract risk
    const defiActions = actions.filter(a => ['yield_farm', 'liquidity_provide', 'stake'].includes(a.type));
    if (defiActions.length > 0) {
      risks.push({
        type: 'smart_contract',
        level: 'medium',
        description: 'DeFi protocols carry smart contract and protocol risks'
      });
    }

    // Cross-chain complexity
    const chainCount = new Set(actions.map(a => a.chain)).size;
    if (chainCount > 2) {
      risks.push({
        type: 'cross_chain',
        level: chainCount > 3 ? 'high' : 'medium',
        description: `Operations across ${chainCount} chains increase complexity and bridge risks`
      });
    }

    // High-risk strategy assessment
    if (strategy?.riskLevel === 'high') {
      risks.push({
        type: 'strategy',
        level: 'high',
        description: 'High-risk strategy may result in significant losses during market downturns'
      });
    }

    // Concentration risk
    const assetTypes = new Set(actions.map(a => a.asset));
    const totalAmount = actions.reduce((sum, a) => sum + (a.amount || 0), 0);
    const largestPosition = Math.max(...actions.map(a => (a.amount || 0) / totalAmount));
    
    if (largestPosition > 0.5) {
      risks.push({
        type: 'concentration',
        level: 'high',
        description: 'Portfolio is heavily concentrated in a single position'
      });
    }

    return risks;
  }

  // Keep original method for backward compatibility
  assessRisks(actions) {
    return this.assessEnhancedRisks(actions, null);
  }
}

export const aiParser = new AIInvestmentParser();