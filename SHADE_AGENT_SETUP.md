# Shade Agent Local Setup

This AI Investment Copilot now connects to a local Shade Agent running on `localhost:3000` instead of using simulation mode.

## Prerequisites

1. Make sure you have the `shade-agent-template` running locally
2. The shade agent should be accessible at `http://localhost:3000`

## Required Endpoints

The AI Investment Copilot expects the following endpoints to be available:

- `GET /api/agent-account` - Returns agent account info
- `GET /api/eth-account` - Returns ETH account info  
- `GET /api/transaction` - Executes transactions
- `POST /api/sign` - Signs transaction payloads (optional, for advanced use cases)

## Setup Instructions

1. **Start the Shade Agent Server:**
   ```bash
   cd ../shade-agent-template
   npm install
   npm start
   ```

2. **Verify Connection:**
   The shade agent server should be running on port 3000. You can test it by visiting:
   - http://localhost:3000/api/agent-account
   - http://localhost:3000/api/eth-account

3. **Start the AI Investment Copilot:**
   ```bash
   npm run dev
   ```

## Environment Variables

You can configure the shade agent URL using the `NEXT_PUBLIC_SHADE_AGENT_URL` environment variable:

```bash
# .env.local
NEXT_PUBLIC_SHADE_AGENT_URL=http://localhost:3000
```

If not set, it defaults to `http://localhost:3000`.

## Troubleshooting

- **Connection refused**: Make sure the shade agent server is running on port 3000
- **CORS errors**: The shade agent server should include CORS headers for localhost:3000
- **Invalid responses**: Check that the shade agent endpoints return the expected JSON format

## Changes Made

- Removed simulation mode from `ShadeAgentService`
- Added HTTP requests to local shade agent endpoints
- Updated initialization to test connection to localhost:3000
- Added `getEthAccount()` method for ETH account information
- Modified status reporting to show connection to localhost