/**
 * NEAR Shade Agent Integration Service
 * Handles step-by-step transaction execution via Shade Agent prompts
 */

export class ShadeAgentService {
  constructor() {
    this.isConnected = false;
    this.agentEndpoint = process.env.NEXT_PUBLIC_SHADE_AGENT_ENDPOINT || 'https://shade-agent.near.org';
  }

  /**
   * Initialize connection to NEAR Shade Agent
   */
  async initialize() {
    try {
      // Check if Shade Agent is available
      if (typeof window !== 'undefined' && window.shadeAgent) {
        this.isConnected = true;
        return { success: true, message: 'Shade Agent connected' };
      }

      // Fallback: simulate Shade Agent for development
      this.isConnected = true;
      return { success: true, message: 'Shade Agent simulation mode' };
    } catch (error) {
      console.error('Shade Agent initialization failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Execute a single transaction step via Shade Agent
   */
  async executeStep(step, stepIndex, totalSteps) {
    if (!this.isConnected) {
      throw new Error('Shade Agent not connected');
    }

    try {
      const prompt = this.generateStepPrompt(step, stepIndex, totalSteps);
      
      // Call Shade Agent with the prompt
      const result = await this.callShadeAgent(prompt);
      
      if (result.success) {
        return {
          success: true,
          txHash: result.txHash || `shade_tx_${Date.now()}`,
          message: `Step ${stepIndex + 1} completed successfully`,
          shadeResponse: result.response
        };
      } else {
        return {
          success: false,
          error: result.error || 'Shade Agent execution failed',
          shadeResponse: result.response
        };
      }
    } catch (error) {
      console.error('Shade Agent step execution failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate a natural language prompt for Shade Agent
   */
  generateStepPrompt(step, stepIndex, totalSteps) {
    const { type, asset, amount, chain, details, profitReason, expectedYield } = step;
    
    let basePrompt = `Execute step ${stepIndex + 1} of ${totalSteps}: `;
    
    switch (type) {
      case 'stake':
        basePrompt += `Stake ${amount} ${asset} on ${chain}`;
        if (details?.stakingProtocol) {
          basePrompt += ` using ${details.stakingProtocol}`;
        }
        if (expectedYield) {
          basePrompt += `. Expected yield: ${expectedYield}`;
        }
        break;
        
      case 'invest':
      case 'buy':
        basePrompt += `Buy ${amount} USD worth of ${asset} on ${chain}`;
        break;
        
      case 'yield_farm':
        basePrompt += `Deposit ${amount} ${asset} for yield farming on ${chain}`;
        if (details?.protocol) {
          basePrompt += ` using ${details.protocol}`;
        }
        if (expectedYield) {
          basePrompt += `. Target yield: ${expectedYield}`;
        }
        break;
        
      case 'liquidity_provide':
        const pair = details?.liquidityPair || `${asset}/USDC`;
        basePrompt += `Provide liquidity for ${pair} pair on ${chain}`;
        if (details?.protocol) {
          basePrompt += ` using ${details.protocol}`;
        }
        if (expectedYield) {
          basePrompt += `. Expected rewards: ${expectedYield}`;
        }
        break;
        
      case 'swap':
        basePrompt += `Swap ${amount} ${asset} to ${details?.targetAsset || 'USDC'} on ${chain}`;
        break;
        
      case 'hold':
        basePrompt += `Transfer ${amount} ${asset} to secure wallet on ${chain}`;
        break;
        
      default:
        basePrompt += `Execute ${type} action with ${amount} ${asset} on ${chain}`;
    }

    // Add context about why this step is profitable
    if (profitReason) {
      basePrompt += `\n\nReason: ${profitReason}`;
    }

    // Add execution instructions
    basePrompt += `\n\nPlease confirm and execute this transaction. Use the most cost-effective method available.`;
    
    return basePrompt;
  }

  /**
   * Call NEAR Shade Agent with a prompt
   */
  async callShadeAgent(prompt) {
    try {
      // If window.shadeAgent is available, use it
      if (typeof window !== 'undefined' && window.shadeAgent) {
        const result = await window.shadeAgent.execute(prompt);
        return result;
      }

      // Fallback: Simulate Shade Agent response for development
      return await this.simulateShadeAgent(prompt);
    } catch (error) {
      console.error('Shade Agent call failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Simulate Shade Agent for development/testing
   */
  async simulateShadeAgent(prompt) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));
    
    // Simulate success/failure based on prompt complexity
    const shouldSucceed = Math.random() > 0.1; // 90% success rate
    
    if (shouldSucceed) {
      return {
        success: true,
        txHash: `shade_sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        response: `Shade Agent successfully executed: ${prompt.split(':')[1]?.trim() || 'transaction'}`,
        gasUsed: (Math.random() * 0.01).toFixed(6),
        blockHeight: Math.floor(Math.random() * 1000000) + 100000000
      };
    } else {
      return {
        success: false,
        error: 'Simulated network error or insufficient funds',
        response: 'Transaction failed during simulation'
      };
    }
  }

  /**
   * Get Shade Agent status
   */
  getStatus() {
    return {
      connected: this.isConnected,
      endpoint: this.agentEndpoint,
      mode: typeof window !== 'undefined' && window.shadeAgent ? 'production' : 'simulation'
    };
  }

  /**
   * Execute multiple steps with user confirmation for each
   */
  async executeStepsWithConfirmation(steps, onStepStart, onStepComplete, onStepError) {
    const results = [];
    
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      
      try {
        // Notify that step is starting
        if (onStepStart) {
          await onStepStart(step, i, steps.length);
        }

        // Execute the step
        const result = await this.executeStep(step, i, steps.length);
        
        results.push({
          stepIndex: i,
          step,
          result
        });

        // Notify step completion
        if (result.success && onStepComplete) {
          await onStepComplete(step, i, result);
        } else if (!result.success && onStepError) {
          await onStepError(step, i, result);
        }

        // Add delay between steps
        if (i < steps.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

      } catch (error) {
        const errorResult = {
          success: false,
          error: error.message
        };
        
        results.push({
          stepIndex: i,
          step,
          result: errorResult
        });

        if (onStepError) {
          await onStepError(step, i, errorResult);
        }
      }
    }

    return {
      success: results.every(r => r.result.success),
      results,
      completed: results.filter(r => r.result.success).length,
      failed: results.filter(r => !r.result.success).length
    };
  }
}

export const shadeAgent = new ShadeAgentService();