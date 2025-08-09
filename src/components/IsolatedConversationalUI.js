import React, { useState, useRef, useEffect, memo } from 'react';
import { Send, Bot, User, AlertCircle, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { aiParser } from '../services/ai-parser';
import { chainAbstraction } from '../services/chain-abstraction';
import TransactionPreview from './TransactionPreview';
import PathVisualization from './PathVisualization';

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
  
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPreview, setCurrentPreview] = useState(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (type, content, extra = {}) => {
    const newMessage = {
      id: Date.now(),
      type,
      content,
      timestamp: new Date(),
      ...extra
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage.id;
  };

  const updateMessage = (id, updates) => {
    setMessages(prev => prev.map(msg => 
      msg.id === id ? { ...msg, ...updates } : msg
    ));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    
    // Add user message
    addMessage('user', userMessage);
    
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
        } catch (e) {
          // Use fallback parsing if JSON parse fails
          parsedData = parseResult.fallback || aiParser.createFallbackParsing(userMessage);
        }
        
        const { actions, totalAmount, currency } = parsedData;
        
        // Generate transaction preview
        const preview = aiParser.generateTransactionPreview(parsedData);
        
        // Show preview
        setCurrentPreview({
          transactions: actions,
          totalAmount,
          currency,
          summary: preview.summary,
          steps: preview.steps,
          estimatedTime: preview.estimatedTime,
          risks: preview.risks,
          originalRequest: userMessage
        });

        updateMessage(loadingId, { 
          content: `I've prepared a transaction plan for ${preview.summary}. Please review the details below and click Execute when ready.`,
          isLoading: false
        });

      } else {
        // Check if there's fallback data to use
        if (parseResult.fallback) {
          const preview = aiParser.generateTransactionPreview(parseResult.fallback);
          
          setCurrentPreview({
            transactions: parseResult.fallback.actions,
            totalAmount: parseResult.fallback.totalAmount,
            currency: parseResult.fallback.currency,
            summary: preview.summary,
            steps: preview.steps,
            estimatedTime: preview.estimatedTime,
            risks: preview.risks,
            originalRequest: userMessage
          });

          updateMessage(loadingId, { 
            content: `I've created a basic transaction plan based on your request. Please review the details below and click Execute when ready.`,
            isLoading: false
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
  };

  const handleExecute = async () => {
    if (!currentPreview || isExecuting) return;
    
    setIsExecuting(true);
    const executionId = addMessage('bot', 'Executing transactions...', { 
      isLoading: true 
    });

    try {
      const result = await chainAbstraction.executeTransactions(
        currentPreview.transactions
      );

      if (result.success) {
        updateMessage(executionId, { 
          content: `✅ Successfully executed ${currentPreview.transactions.length} transactions! Your portfolio has been updated.`,
          isLoading: false,
          isSuccess: true
        });
        
        toast.success('Transactions executed successfully!');
        setCurrentPreview(null);
      } else {
        updateMessage(executionId, { 
          content: `❌ Execution failed: ${result.error}`,
          isLoading: false,
          isError: true
        });
        toast.error('Transaction execution failed');
      }

    } catch (error) {
      console.error('Execution error:', error);
      updateMessage(executionId, { 
        content: `❌ Execution failed: ${error.message}`,
        isLoading: false,
        isError: true
      });
      toast.error('Transaction execution failed');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleCancel = () => {
    setCurrentPreview(null);
    addMessage('bot', 'Transaction cancelled. Feel free to make another request!');
  };

  // Memoized message component to prevent individual message re-renders
  const Message = memo(({ message }) => (
    <div
      className={`flex items-start space-x-3 ${
        message.type === 'user' ? 'justify-end' : 'justify-start'
      }`}
    >
      {message.type === 'bot' && (
        <div className="flex-shrink-0 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}
      
      <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg ${
        message.type === 'user' 
          ? 'bg-blue-500 text-white ml-auto' 
          : message.isError
            ? 'bg-red-50 border border-red-200 text-red-700'
            : message.isSuccess
              ? 'bg-green-50 border border-green-200 text-green-700'
              : 'bg-gray-100 text-gray-700'
      }`}>
        <div className="flex items-center space-x-2">
          {message.isLoading && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
          )}
          {message.isError && <AlertCircle className="w-4 h-4" />}
          {message.isSuccess && <CheckCircle className="w-4 h-4" />}
          <p className="text-sm leading-relaxed">{message.content}</p>
        </div>
        <p className="text-xs opacity-60 mt-2">
          {message.timestamp.toLocaleTimeString()}
        </p>
      </div>
      
      {message.type === 'user' && (
        <div className="flex-shrink-0 w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center">
          <User className="w-4 h-4 text-white" />
        </div>
      )}
    </div>
  ));

  return (
    <div className="flex flex-col h-[600px] bg-card rounded-lg">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((message) => (
          <Message key={message.id} message={message} />
        ))}
        
        {currentPreview && (
          <div className="border-t pt-4">
            <TransactionPreview
              preview={currentPreview}
              onExecute={handleExecute}
              onCancel={handleCancel}
              isExecuting={isExecuting}
            />
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t p-4 bg-card">
        <form onSubmit={handleSubmit} className="flex space-x-3">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Tell me what you'd like to invest in..."
            disabled={isLoading || isExecuting}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLoading || isExecuting || !inputValue.trim()}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
});

export default IsolatedConversationalUI;