import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, User, AlertCircle, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { aiParser } from '../services/ai-parser';
import { chainAbstraction } from '../services/chain-abstraction';
import TransactionPreview from './TransactionPreview';
import PathVisualization from './PathVisualization';

const ConversationalUI = React.memo(() => {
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

    const userInput = inputValue;
    setInputValue('');
    addMessage('user', userInput);
    setIsLoading(true);

    try {
      const botMessageId = addMessage('bot', 'Analyzing your investment request...', { 
        status: 'thinking' 
      });

      const parseResult = await aiParser.parseInvestmentCommand(userInput);
      
      if (!parseResult.success) {
        updateMessage(botMessageId, {
          content: `I had trouble parsing that. ${parseResult.error}. Let me try with a basic interpretation...`,
          status: 'error'
        });
        
        if (parseResult.fallback) {
          const preview = aiParser.generateTransactionPreview(parseResult.fallback);
          updateMessage(botMessageId, {
            content: "Here's what I understood from your request:",
            status: 'success',
            preview: preview,
            parsedData: parseResult.fallback
          });
          setCurrentPreview({ preview, parsedData: parseResult.fallback });
        }
      } else {
        const preview = aiParser.generateTransactionPreview(parseResult.data);
        updateMessage(botMessageId, {
          content: "Perfect! I've analyzed your investment plan. Here's what I'll execute:",
          status: 'success',
          preview: preview,
          parsedData: parseResult.data
        });
        setCurrentPreview({ preview, parsedData: parseResult.data });
      }

    } catch (error) {
      console.error('Error processing request:', error);
      toast.error('Failed to process your request');
      addMessage('bot', 'Sorry, I encountered an error processing your request. Please try again.', {
        status: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const executeInvestmentPlan = async (parsedData) => {
    if (!parsedData) return;

    setIsExecuting(true);
    const executionMessageId = addMessage('bot', 'Executing your investment plan...', {
      status: 'executing'
    });

    try {
      const result = await chainAbstraction.executeInvestmentPlan(parsedData);
      
      if (result.success) {
        updateMessage(executionMessageId, {
          content: `🎉 Investment plan executed successfully! ${result.summary.successful}/${result.summary.totalTransactions} transactions completed.`,
          status: 'success',
          executionResult: result
        });
        toast.success('Investment plan executed successfully!');
      } else {
        updateMessage(executionMessageId, {
          content: `⚠️ Partial execution: ${result.summary.successful}/${result.summary.totalTransactions} transactions completed. Some steps failed.`,
          status: 'warning',
          executionResult: result
        });
        toast.error('Some transactions failed');
      }
    } catch (error) {
      updateMessage(executionMessageId, {
        content: 'Failed to execute investment plan. Please check your wallet connection and try again.',
        status: 'error'
      });
      toast.error('Execution failed');
    } finally {
      setIsExecuting(false);
      setCurrentPreview(null);
    }
  };

  const MessageBubble = ({ message }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`flex items-start space-x-2 max-w-3xl ${message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
        <div className={`w-8 h-8 rounded-full flex items-center justify-center w-[65px] h-[34px] ${
          message.type === 'user' ? 'bg-blue-500' : 'bg-gray-700'
        }`}>
          {message.type === 'user' ? 
            <User className="w-4 h-4 text-white" /> : 
            <Bot className="w-4 h-4 text-white" />
          }
        </div>
        
        <div className={`rounded-lg px-4 py-2 ${
          message.type === 'user' 
            ? 'bg-blue-500 text-white' 
            : 'bg-gray-200 text-gray-900'
        }`}>
          <p className="text-sm">{message.content}</p>
          
          {message.status && (
            <div className="flex items-center mt-2 text-xs opacity-75">
              {message.status === 'thinking' && <Clock className="w-3 h-3 mr-1" />}
              {message.status === 'success' && <CheckCircle className="w-3 h-3 mr-1" />}
              {message.status === 'error' && <AlertCircle className="w-3 h-3 mr-1" />}
              {message.status === 'executing' && <TrendingUp className="w-3 h-3 mr-1 animate-pulse" />}
            </div>
          )}

          {message.preview && (
            <div className="mt-3">
              <TransactionPreview 
                preview={message.preview}
                parsedData={message.parsedData}
                onExecute={() => executeInvestmentPlan(message.parsedData)}
                isExecuting={isExecuting}
              />
            </div>
          )}

          {message.parsedData && (
            <div className="mt-3">
              <PathVisualization actions={message.parsedData.actions} />
            </div>
          )}

          <div className="text-xs opacity-50 mt-1">
            {message.timestamp.toLocaleTimeString()}
          </div>
        </div>
      </div>
    </motion.div>
  );

  const suggestedPrompts = [
    "Invest $500 across ETH, SOL, and stablecoins",
    "Stake 100 NEAR tokens",
    "Put $300 into DeFi with 70% ETH, 30% staked SOL",
    "Convert $200 to crypto and stake half of it"
  ];

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b border-gray-200 px-6 py-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-card-foreground">AI Investment Copilot</h1>
            <p className="text-sm text-card-foreground">Cross-chain investment assistant</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <AnimatePresence>
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
        </AnimatePresence>
        
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start mb-4"
          >
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-gray-200 rounded-lg px-4 py-2">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested prompts */}
      {messages.length === 1 && (
        <div className="px-6 py-2">
          <p className="text-sm text-gray-600 mb-2">Try these examples:</p>
          <div className="flex flex-wrap gap-2">
            {suggestedPrompts.map((prompt, index) => (
              <button
                key={index}
                onClick={() => setInputValue(prompt)}
                className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full hover:bg-blue-200 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="text-card-foreground border-t border-gray-200 px-6 py-4">
        <form onSubmit={handleSubmit} className="flex space-x-4">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Tell me what you'd like to invest in..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-500"
            disabled={isLoading || isExecuting}
          />
          <button
            type="submit"
            disabled={isLoading || isExecuting || !inputValue.trim()}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
});

export default ConversationalUI;