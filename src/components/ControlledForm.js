import React, {useState} from 'react'
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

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
            <Input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Tell me what you'd like to invest in..."
                className="flex-1"
            />
            <Button
                type="submit"
                disabled={!inputValue.trim()}
                size="default"
            >
                <Send className="w-4 h-4 mr-2" />
                Send
            </Button>
        </form>
    )
}


// I want to maintain state here so the entire ConversationalUI doesn't re-render
/// I could move the button as well over



