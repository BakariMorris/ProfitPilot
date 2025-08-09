import { GoogleGenAI } from '@google/genai';

const genai = new GoogleGenAI({ 
  apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY 
});

export class AIInvestmentParser {
  async parseInvestmentCommand(userInput) {
    const prompt = `
Parse the following investment command into structured actions. Return a JSON object with the following structure:
{
  "actions": [
    {
      "type": "invest" | "stake" | "hold" | "swap",
      "asset": "ETH" | "SOL" | "USDC" | "BTC" | etc,
      "amount": number,
      "amountType": "fixed" | "percentage",
      "chain": "ethereum" | "solana" | "near" | "polygon",
      "details": {
        "stakingProtocol": string (if type is "stake"),
        "targetAsset": string (if type is "swap"),
        "duration": string (if specified)
      }
    }
  ],
  "totalAmount": number,
  "currency": "USD" | "ETH" | etc,
  "priority": "balanced" | "aggressive" | "conservative"
}

User command: "${userInput}"

Examples:
"Invest $200 into ETH, stake some in Solana, and keep the rest in stablecoins" -> 
{
  "actions": [
    {"type": "invest", "asset": "ETH", "amount": 100, "amountType": "fixed", "chain": "ethereum"},
    {"type": "stake", "asset": "SOL", "amount": 50, "amountType": "fixed", "chain": "solana"},
    {"type": "hold", "asset": "USDC", "amount": 50, "amountType": "fixed", "chain": "ethereum"}
  ],
  "totalAmount": 200,
  "currency": "USD",
  "priority": "balanced"
}`;

    try {
      const response = await genai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: prompt
      });

      const parsedResponse = JSON.parse(response.text);
      return {
        success: true,
        data: parsedResponse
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
          chain: "ethereum"
        }] : [])
      ],
      totalAmount: parseFloat(amount),
      currency: "USD",
      priority: "balanced"
    };
  }

  generateTransactionPreview(parsedCommand) {
    const { actions, totalAmount, currency } = parsedCommand;
    
    return {
      summary: `Investment plan for ${totalAmount} ${currency}`,
      steps: actions.map((action, index) => ({
        id: index + 1,
        description: this.generateStepDescription(action),
        estimatedGas: this.estimateGasCost(action.chain),
        chain: action.chain,
        asset: action.asset,
        amount: action.amount
      })),
      totalSteps: actions.length,
      estimatedTime: actions.length * 30 + 60,
      risks: this.assessRisks(actions)
    };
  }

  generateStepDescription(action) {
    switch (action.type) {
      case 'invest':
        return `Buy ${action.amount} ${action.currency || 'USD'} worth of ${action.asset} on ${action.chain}`;
      case 'stake':
        return `Stake ${action.amount} ${action.asset} on ${action.chain}${action.details?.stakingProtocol ? ` via ${action.details.stakingProtocol}` : ''}`;
      case 'hold':
        return `Hold ${action.amount} ${action.asset} in ${action.chain} wallet`;
      case 'swap':
        return `Swap ${action.amount} ${action.asset} to ${action.details?.targetAsset} on ${action.chain}`;
      default:
        return `Execute ${action.type} action with ${action.asset}`;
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

  assessRisks(actions) {
    const risks = [];
    
    if (actions.some(a => a.type === 'stake')) {
      risks.push({
        type: 'liquidity',
        level: 'medium',
        description: 'Staked assets may have unbonding periods'
      });
    }

    if (actions.length > 3) {
      risks.push({
        type: 'complexity',
        level: 'medium',
        description: 'Multiple cross-chain transactions increase complexity'
      });
    }

    const chainCount = new Set(actions.map(a => a.chain)).size;
    if (chainCount > 2) {
      risks.push({
        type: 'bridge',
        level: 'low',
        description: 'Cross-chain bridges add additional steps'
      });
    }

    return risks;
  }
}

export const aiParser = new AIInvestmentParser();