# AI Investment Copilot with Integrated Shade Agent

This AI Investment Copilot now includes an integrated Shade Agent that runs automatically when you start the development server.

## Quick Start

1. **Install Dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure Environment Variables:**
   Copy `.env.example` to `.env.local` and configure:
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your values:
   ```bash
   # Google Gemini API key for AI parsing
   NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
   
   # NEAR Contract ID for shade agent (REQUIRED)
   NEXT_PUBLIC_contractId=ac.proxy.your-account.testnet
   
   # Shade Agent runs on port 3001 by default
   NEXT_PUBLIC_SHADE_AGENT_URL=http://localhost:3001
   SHADE_AGENT_PORT=3001
   ```

3. **Start the Development Server:**
   ```bash
   pnpm dev
   ```
   
   This will automatically start both:
   - 🤖 Shade Agent server on `http://localhost:3001`
   - 🌐 Next.js frontend on `http://localhost:3000`

## Architecture

```
ai-investment-copilot/
├── src/                    # Next.js frontend
│   ├── components/         # React components
│   ├── services/           # API services
│   └── pages/              # Next.js pages
├── shade-agent/            # Integrated Shade Agent
│   └── src/
│       ├── routes/         # API endpoints
│       ├── utils/          # Ethereum utils
│       └── index.ts        # Server entry point
└── package.json            # Unified dependencies
```

## API Endpoints

The integrated Shade Agent provides:

### Core Endpoints
- `GET /api/agent-account` - NEAR agent account info and balance
- `GET /api/eth-account` - Derived Ethereum address and balance
- `GET /api/transaction` - Execute ETH price oracle transaction
- `POST /api/transaction` - Execute custom transactions (future)

### NEAR Intents Swap Endpoints
- `GET /api/swap/tokens` - Get available tokens for swapping
- `POST /api/swap/quote` - Get swap quote with rates and fees
- `POST /api/swap/execute` - Execute individual swap steps
- `GET /api/swap/status/:depositAddress` - Check swap status
- `POST /api/swap/full-swap` - Complete swap workflow (quote + execute + monitor)

## Prerequisites for Full Functionality

1. **NEAR Account**: Create a NEAR testnet account and set the contract ID
2. **Fund the Agent**: The NEAR agent account needs testnet NEAR tokens
3. **Fund ETH Account**: The derived Ethereum address needs Sepolia ETH
4. **Gemini API Key**: For AI-powered investment parsing
5. **NEAR Private Key**: Required for executing swaps via NEAR Intents
6. **Supported Assets**: NEAR, USDC, USDT, ETH, BTC, ARB (more can be added)

## Development Scripts

```bash
# Start both frontend and shade agent
pnpm dev

# Start only the frontend (if shade agent is running separately)
pnpm frontend:dev

# Start only the shade agent
pnpm shade-agent:dev

# Build for production
pnpm build

# Start production servers
pnpm start
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_SHADE_AGENT_URL` | Shade Agent server URL | `http://localhost:3001` |
| `SHADE_AGENT_PORT` | Port for shade agent server | `3001` |
| `NEXT_PUBLIC_contractId` | NEAR contract ID (REQUIRED) | - |
| `NEXT_PUBLIC_GEMINI_API_KEY` | Google Gemini API key | - |
| `NEXT_PUBLIC_NEAR_NETWORK` | NEAR network | `testnet` |
| `NEAR_ACCOUNT_ID` | NEAR account for swaps | - |
| `NEAR_PRIVATE_KEY` | NEAR private key for swaps | - |
| `SHADE_AGENT_PRIVATE_KEY` | Private key for shade agent | - |

## Troubleshooting

- **Port conflicts**: If port 3001 is in use, change `SHADE_AGENT_PORT` in your `.env.local`
- **CORS errors**: Shade agent is configured to allow requests from localhost:3000
- **Missing contract ID**: Make sure `NEXT_PUBLIC_contractId` is set correctly
- **Network issues**: Check console logs for detailed error messages

## Features

- **Automatic Startup**: Both services start with one command
- **Integrated Logging**: Shade agent logs appear in the same terminal
- **Hot Reload**: Both frontend and shade agent support hot reload during development
- **Unified Build**: Single build command for both services
- **Environment Sharing**: Shared environment variables between frontend and agent
- **Cross-Chain Swaps**: Full NEAR Intents integration for seamless token swaps
- **AI-Powered Swaps**: Natural language swap commands like "Swap 50 NEAR to ETH"