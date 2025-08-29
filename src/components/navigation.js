import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWalletSelector } from '@near-wallet-selector/react-hook';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PPLogo from '/public/ProfitPilot.jpg';

export const Navigation = () => {
  const [action, setAction] = useState(() => { });
  const [label, setLabel] = useState('Loading...');
  
  const { signedAccountId, signIn, signOut } = useWalletSelector();
  console.log('Bakari signedAccountId', signedAccountId);

  useEffect(() => {
    if (signedAccountId) {
      setAction(() => signOut);
      setLabel(`Logout ${signedAccountId}`);
    } else {
      setAction(() => signIn);
      setLabel("Login");
    }
  }, [signedAccountId]);

  return (
    <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <Image priority src={PPLogo} alt="ProfitPilot" width="32" height="32" className="rounded-lg" />
            <span className="font-bold text-lg">ProfitPilot</span>
          </Link>
          
          <div className="flex items-center space-x-4">
            <Badge variant="secondary" className="hidden sm:flex">
              NEAR Chain Abstraction
            </Badge>
            
            <Button 
              onClick={action}
              variant={signedAccountId ? "default" : "outline"}
              size="sm"
            >
              {label}
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};