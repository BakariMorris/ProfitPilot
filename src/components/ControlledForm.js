import React, {useState} from 'react'
import { Send } from 'lucide-react';

export const ControlledForm = ({handleSubmit}) => {
    
  const [inputValue, setInputValue] = useState('');

  const handleLocalSubmit = (e) => {
    e.preventDefault();
    if (inputValue.trim()) {
      handleSubmit(inputValue);
      setInputValue(''); // Clear the input after submission
    }
  }

    return (
        <form onSubmit={handleLocalSubmit} className="flex space-x-3">
            <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Tell me what you'd like to invest in..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50"
            />


            <button
                type="submit"
                disabled={!inputValue.trim()}
                className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 transition-colors"
            >
                <Send className="w-4 h-4" />
                <span>Send</span>
            </button>
        </form>
    )
}


// I want to maintain state here so the entire ConversationalUI doesn't re-render
/// I could move the button as well over



