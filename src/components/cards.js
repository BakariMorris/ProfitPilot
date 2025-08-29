import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const Cards = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Link
        href="https://docs.near.org/build/web3-apps/quickstart"
        target='_blank'
        rel="noopener noreferrer"
        className="block card-hover"
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              Near Docs <span className="ml-2 text-blue-500">→</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Learn how this application works, and what you can build on Near.
            </CardDescription>
          </CardContent>
        </Card>
      </Link>

      <Link
        href="/hello-near"
        rel="noopener noreferrer"
        className="block card-hover"
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              Near Integration <span className="ml-2 text-blue-500">→</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Discover how simple it is to interact with a Near smart contract.
            </CardDescription>
          </CardContent>
        </Card>
      </Link>
    </div>
  );
};