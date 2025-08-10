#!/usr/bin/env node

console.log("🔍 Validating AI Investment Copilot + Shade Agent setup...\n");

const fs = require('fs');
const path = require('path');

// Check required files
const requiredFiles = [
  'package.json',
  '.env.example',
  'src/services/shade-agent.js',
  'shade-agent/src/index.ts',
  'shade-agent/src/routes/agentAccount.ts',
  'shade-agent/src/routes/ethAccount.ts',
  'shade-agent/src/routes/transaction.ts',
  'shade-agent/src/utils/ethereum.ts',
  'shade-agent/src/utils/fetch-eth-price.ts',
  'shade-agent/tsconfig.json',
  'shade-agent/src/routes/swap.ts',
  'src/services/near-intents.js',
  'SHADE_AGENT_SETUP.md'
];

let allFilesExist = true;

console.log("📁 Checking required files:");
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} - MISSING`);
    allFilesExist = false;
  }
});

console.log("\n📦 Checking package.json configuration:");

try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  // Check scripts
  const requiredScripts = ['dev', 'frontend:dev', 'shade-agent:dev', 'shade-agent:build'];
  requiredScripts.forEach(script => {
    if (packageJson.scripts[script]) {
      console.log(`   ✅ Script: ${script}`);
    } else {
      console.log(`   ❌ Script: ${script} - MISSING`);
      allFilesExist = false;
    }
  });
  
  // Check dependencies
  const requiredDeps = [
    '@hono/node-server', 'hono', 'ethers', 'concurrently', '@neardefi/shade-agent-js',
    '@defuse-protocol/one-click-sdk-typescript', '@near-js/accounts', '@near-js/tokens'
  ];
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies[dep]) {
      console.log(`   ✅ Dependency: ${dep}`);
    } else {
      console.log(`   ❌ Dependency: ${dep} - MISSING`);
      allFilesExist = false;
    }
  });
  
  // Check dev dependencies
  const requiredDevDeps = ['tsx', 'typescript', '@types/node'];
  requiredDevDeps.forEach(dep => {
    if (packageJson.devDependencies[dep]) {
      console.log(`   ✅ Dev Dependency: ${dep}`);
    } else {
      console.log(`   ❌ Dev Dependency: ${dep} - MISSING`);
      allFilesExist = false;
    }
  });
  
} catch (error) {
  console.log(`   ❌ Error reading package.json: ${error.message}`);
  allFilesExist = false;
}

console.log("\n🔧 Checking environment configuration:");

// Check .env.example
try {
  const envExample = fs.readFileSync('.env.example', 'utf8');
  const requiredEnvVars = [
    'NEXT_PUBLIC_SHADE_AGENT_URL', 'SHADE_AGENT_PORT', 'NEXT_PUBLIC_contractId',
    'NEAR_ACCOUNT_ID', 'NEAR_PRIVATE_KEY', 'SHADE_AGENT_PRIVATE_KEY'
  ];
  
  requiredEnvVars.forEach(envVar => {
    if (envExample.includes(envVar)) {
      console.log(`   ✅ Environment variable: ${envVar}`);
    } else {
      console.log(`   ❌ Environment variable: ${envVar} - MISSING`);
      allFilesExist = false;
    }
  });
} catch (error) {
  console.log(`   ❌ Error reading .env.example: ${error.message}`);
  allFilesExist = false;
}

console.log("\n" + "=".repeat(50));

if (allFilesExist) {
  console.log("🎉 Setup validation PASSED!");
  console.log("\n📋 Next steps:");
  console.log("1. Copy .env.example to .env.local");
  console.log("2. Configure your environment variables (including NEAR private key)");
  console.log("3. Run 'pnpm install' to install dependencies");
  console.log("4. Run 'pnpm dev' to start both servers");
  console.log("\n🚀 NEW: NEAR Intents Swap Features:");
  console.log("• AI-powered swap commands: 'Swap 50 NEAR to ETH'");
  console.log("• Cross-chain token swaps via NEAR Intents");
  console.log("• Supported assets: NEAR, USDC, USDT, ETH, BTC, ARB");
  console.log("• Real-time swap quotes and status monitoring");
  console.log("\n🔗 For detailed setup instructions, see SHADE_AGENT_SETUP.md");
} else {
  console.log("❌ Setup validation FAILED!");
  console.log("\nSome required files or configurations are missing.");
  console.log("Please check the errors above and fix them before proceeding.");
}

console.log("");