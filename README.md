# 🤖 AI-Powered Cross-Chain Investment Copilot

A revolutionary dApp that combines AI natural language processing with NEAR's chain abstraction to automate cross-chain investment strategies. Simply tell the AI what you want to invest in using natural language, and watch as it executes complex multi-chain transactions seamlessly.

## 🌟 Wow Moment

**User types:** *"Invest $200 into ETH, stake some in Solana, and keep the rest in stablecoins"*

**AI Copilot automatically:** 
- Parses the natural language request
- Creates a structured investment plan with transaction previews
- Executes all steps across multiple chains via NEAR's chain abstraction
- Shows animated visualization of funds moving across chains
- Updates real-time portfolio dashboard

## ✨ Key Features

### 🤖 AI-Powered Natural Language Processing
- Parse investment commands in plain English
- Intelligent fallback parsing for complex requests
- Transaction preview with risk assessment
- Smart error handling and suggestions

### ⚡ NEAR Chain Abstraction Integration
- Seamless cross-chain transaction execution
- Support for Ethereum, Solana, Polygon, and NEAR
- Unified wallet connection experience
- Gas optimization across chains

### 🎨 Stunning User Interface
- Conversational AI chat interface
- Animated cross-chain transaction path visualization
- Real-time portfolio dashboard with charts
- Responsive design with smooth animations

### 📊 Real-Time Portfolio Management
- Live balance tracking across multiple chains
- Performance analytics with historical data
- Chain allocation visualization
- Risk assessment and alerts

## 🏗️ Architecture

```
┌─────────────────┐    ┌───────────────────┐    ┌─────────────────────┐
│   AI Parser     │    │ Chain Abstraction │    │   UI Components     │
│                 │    │                   │    │                     │
│ • OpenAI GPT    │───▶│ • NEAR Protocol   │◀──▶│ • Conversational UI │
│ • NLP Processing│    │ • Multi-chain     │    │ • Path Visualization│
│ • Fallback Logic│    │ • Wallet Selector │    │ • Portfolio Dashboard│
└─────────────────┘    └───────────────────┘    └─────────────────────┘
```

## 🚀 Getting Started

### Prerequisites
- Node.js (version >= 18)
- npm or pnpm
- Google Gemini API key (for AI parsing)

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd ai-investment-copilot
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env.local
```

Edit `.env.local` with your configurations:
```env
NEXT_PUBLIC_GEMINI_API_KEY=your_gemini_api_key_here
NEXT_PUBLIC_NEAR_NETWORK=testnet
NEXT_PUBLIC_DEMO_MODE=true
```

4. **Run the development server**
```bash
pnpm dev
```

This will automatically start both:
- 🤖 Shade Agent server on `http://localhost:3001`
- 🌐 Next.js frontend on `http://localhost:3000`

5. **Open the application**
Visit [http://localhost:3000](http://localhost:3000) to see the AI Investment Copilot in action!

## 💡 Usage Examples

Try these natural language commands in the AI chat:

- *"Invest $500 across ETH, SOL, and stablecoins"*
- *"Stake 100 NEAR tokens"*
- *"Put $300 into DeFi with 70% ETH, 30% staked SOL"*
- *"Convert $200 to crypto and stake half of it"*

## 🛠️ Tech Stack

**Frontend:**
- Next.js 15 (React Framework)
- Tailwind CSS (Styling)
- Framer Motion (Animations)
- Recharts (Data Visualization)
- Lucide React (Icons)

**AI & Language Processing:**
- Google Gemini API
- Custom prompt engineering
- Fallback parsing logic

**Blockchain Integration:**
- NEAR API JS
- NEAR Wallet Selector
- Web3Modal (for EVM chains)
- Multi-chain abstraction layer

**State Management:**
- React Hooks
- TanStack Query
- Context API

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_NEAR_NETWORK` | NEAR network (mainnet/testnet) | `testnet` |
| `NEXT_PUBLIC_GEMINI_API_KEY` | Google Gemini API key for AI parsing | Required |
| `NEXT_PUBLIC_DEMO_MODE` | Enable demo mode | `true` |
| `NEXT_PUBLIC_CONTRACT_NAME` | NEAR contract name | `hello.near-examples.testnet` |
| `NEXT_PUBLIC_SHADE_AGENT_URL` | Shade Agent server URL | `http://localhost:3000` |

### Supported Chains

- **NEAR Protocol** - Native chain with full functionality
- **Ethereum** - Via chain abstraction (testnet ready)
- **Solana** - Via chain abstraction (testnet ready) 
- **Polygon** - Via chain abstraction (testnet ready)

## 🏆 NEAR Hackathon Highlights

This project showcases several cutting-edge NEAR technologies:

1. **Chain Abstraction** - Seamless multi-chain interactions
2. **Wallet Selector** - Universal wallet connection
3. **Function Call Keys** - Streamlined transaction signing
4. **Cross-Chain Bridges** - Asset movement across chains

## 🎯 Demo Features

- **AI Command Parsing** - Natural language to structured actions
- **Transaction Previews** - Visual confirmation before execution
- **Animated Path Visualization** - See your funds move across chains
- **Portfolio Analytics** - Real-time balance and performance tracking
- **Risk Assessment** - Intelligent risk evaluation for strategies

## 🚧 Development

### Project Structure
```
src/
├── components/          # React components
│   ├── IsolatedConversationalUI.js
│   ├── TransactionPreview.js
│   ├── PathVisualization.js
│   └── PortfolioDashboard.js
├── services/           # Business logic
│   ├── ai-parser.js
│   ├── chain-abstraction.js
│   └── shade-agent.js
├── pages/              # Next.js pages
└── styles/             # CSS styles
shade-agent/            # Integrated Shade Agent
├── src/
│   ├── routes/         # API endpoints
│   ├── utils/          # Ethereum utilities
│   └── index.ts        # Server entry point
└── tsconfig.json       # TypeScript config
```

### Available Scripts

```bash
pnpm dev              # Start both frontend and shade agent
pnpm frontend:dev     # Start only the frontend
pnpm shade-agent:dev  # Start only the shade agent
pnpm build           # Build both for production
pnpm start           # Start both production servers
pnpm lint            # Run ESLint
```

## 🤝 Contributing

We welcome contributions! This project was built for the NEAR Hackathon and demonstrates the power of combining AI with blockchain technology.

## 📝 License

MIT License - built with ❤️ for the NEAR ecosystem.

## 🙏 Acknowledgments

- NEAR Foundation for the amazing chain abstraction technology
- Google for providing the Gemini AI model for natural language processing
- The NEAR developer community for inspiration and support

---

**🚀 Ready to revolutionize DeFi with AI? Start building on NEAR today!**
