import React, { useState, useRef, useEffect, memo, useCallback, useMemo } from 'react';
import { Send, Bot, User, AlertCircle, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { aiParser } from '../services/ai-parser';
import { chainAbstraction } from '../services/chain-abstraction';
import { shadeAgent } from '../services/shade-agent';
import TransactionPreview from './TransactionPreview';
import PathVisualization from './PathVisualization';
import { ControlledForm } from './ControlledForm';
import { THEME_COLORS } from '../constants/theme';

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
        <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
          <Bot className="w-4 h-4 text-white" />
        </div>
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
          <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
            <div className="space-y-3">
              {/* Summary */}
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">Total Amount:</span>
                <span className="text-sm font-bold">{message.previewData.totalAmount} {message.previewData.currency}</span>
              </div>
              
              {/* Steps */}
              <div className="space-y-2">
                <span className="font-medium text-sm">Steps ({message.previewData.steps?.length || 0}):</span>
                {message.previewData.steps?.map((step, index) => (
                  <div key={index} className="flex items-center space-x-2 text-xs bg-white p-2 rounded">
                    <span className="w-4 h-4 bg-blue-100 rounded-full flex items-center justify-center text-xs font-bold">
                      {index + 1}
                    </span>
                    <span>{step.type} {step.amount} {step.asset} on {step.chain}</span>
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
                <button
                  onClick={() => onExecute && onExecute()}
                  disabled={!isShadeAgentReady}
                  className="px-4 py-2 bg-blue-500 text-white rounded-md text-sm hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Execute Plan</span>
                </button>
                <button
                  onClick={() => onCancel && onCancel()}
                  className="px-4 py-2 bg-gray-500 text-white rounded-md text-sm hover:bg-gray-600 flex items-center space-x-2"
                >
                  <span>Cancel</span>
                </button>
              </div>
              
              {/* Shade Agent Status */}
              {shadeAgentStatus && (
                <div className="text-xs text-gray-600 mt-2">
                  Agent Status: {shadeAgentStatus.ready ? '🟢 Ready' : '🔴 Not Ready'} ({shadeAgentStatus.mode})
                </div>
              )}
            </div>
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
    setMessages(prev => [...prev, newMessage]);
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
    
    const steps = currentPreview.transactions || currentPreview.steps || [];
    const totalSteps = steps.length;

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
          setCurrentExecutingStep(stepIndex);
          
          const stepMessage = `🔄 Step ${stepIndex + 1}/${totalSteps}: ${step.description || `${step.type} ${step.amount} ${step.asset}`}`;
          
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
        }
      );

      // Final execution result
      if (result.success) {
        const successContent = result.failed > 0 
          ? `🎉 All ${totalSteps} steps executed successfully via NEAR Shade Agent!\n\n✅ Completed: ${result.completed}${result.failed > 0 ? `\n❌ Failed: ${result.failed}` : ''}\n\nYour investment portfolio has been updated according to the profit optimization strategy.`
          : `🎉 All ${totalSteps} steps executed successfully via NEAR Shade Agent!\n\n✅ Completed: ${result.completed}\n\nYour investment portfolio has been updated according to the profit optimization strategy.`;
          
        updateMessage(executionId, { 
          content: successContent,
          isLoading: false,
          isSuccess: true
        });
        
        toast.success(`Portfolio updated! ${result.completed}/${totalSteps} steps completed.`);
        setCurrentPreview(null);
      } else {
        const failureContent = `⚠️ Execution completed with some issues:\n\n✅ Successful: ${result.completed}${result.failed > 0 ? `\n❌ Failed: ${result.failed}` : ''}\n\nPlease check individual step results above for details.`;
        
        updateMessage(executionId, { 
          content: failureContent,
          isLoading: false,
          isError: result.failed > result.completed
        });
        
        if (result.completed > 0) {
          toast.success(`Partial success: ${result.completed}/${totalSteps} steps completed.`);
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
  }, [currentPreview, isShadeAgentReady, addMessage, updateMessage]);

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
    <div className="flex flex-col h-[600px] bg-card rounded-lg">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messagesList}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t p-4 bg-card">
          <ControlledForm handleSubmit={handleSubmit} />
      </div>
    </div>
  );
});

export default IsolatedConversationalUI;