import Link from 'next/link';

export const Cards = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Link
        href="https://docs.near.org/build/web3-apps/quickstart"
        className="bg-card rounded-lg border p-6 card-hover block"
        target='_blank'
        rel="noopener noreferrer"
      >
        <h2 className="text-xl font-semibold text-card-foreground mb-2 flex items-center">
          Near Docs <span className="ml-2 text-blue-500">→</span>
        </h2>
        <p className="text-muted-foreground text-sm">
          Learn how this application works, and what you can build on Near.
        </p>
      </Link>

      <Link
        href="/hello-near"
        className="bg-card rounded-lg border p-6 card-hover block"
        rel="noopener noreferrer"
      >
        <h2 className="text-xl font-semibold text-card-foreground mb-2 flex items-center">
          Near Integration <span className="ml-2 text-blue-500">→</span>
        </h2>
        <p className="text-muted-foreground text-sm">
          Discover how simple it is to interact with a Near smart contract.
        </p>
      </Link>
    </div>
  );
};