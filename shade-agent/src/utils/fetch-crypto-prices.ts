// Multi-cryptocurrency price fetching utilities

// Fetch SOL price from OKX
async function getSOLPriceFromOKX(): Promise<number | null> {
  try {
    console.log("Fetching SOL price from OKX...");
    const response = await fetch(
      "https://www.okx.com/api/v5/market/ticker?instId=SOL-USDT",
    );
    if (!response.ok) {
      throw new Error(`OKX API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data[0].last);
    console.log(`OKX SOL Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching SOL price from OKX:", error);
    return null;
  }
}

// Fetch SOL price from Coinbase
async function getSOLPriceFromCoinbase(): Promise<number | null> {
  try {
    console.log("Fetching SOL price from Coinbase...");
    const response = await fetch(
      "https://api.coinbase.com/v2/prices/SOL-USD/spot",
    );
    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data.amount);
    console.log(`Coinbase SOL Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching SOL price from Coinbase:", error);
    return null;
  }
}

// Fetch ADA price from OKX
async function getADAPriceFromOKX(): Promise<number | null> {
  try {
    console.log("Fetching ADA price from OKX...");
    const response = await fetch(
      "https://www.okx.com/api/v5/market/ticker?instId=ADA-USDT",
    );
    if (!response.ok) {
      throw new Error(`OKX API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data[0].last);
    console.log(`OKX ADA Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching ADA price from OKX:", error);
    return null;
  }
}

// Fetch ADA price from Coinbase
async function getADAPriceFromCoinbase(): Promise<number | null> {
  try {
    console.log("Fetching ADA price from Coinbase...");
    const response = await fetch(
      "https://api.coinbase.com/v2/prices/ADA-USD/spot",
    );
    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data.amount);
    console.log(`Coinbase ADA Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching ADA price from Coinbase:", error);
    return null;
  }
}

// Fetch ETH price from OKX
async function getETHPriceFromOKX(): Promise<number | null> {
  try {
    console.log("Fetching ETH price from OKX...");
    const response = await fetch(
      "https://www.okx.com/api/v5/market/ticker?instId=ETH-USDT",
    );
    if (!response.ok) {
      throw new Error(`OKX API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data[0].last);
    console.log(`OKX ETH Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching ETH price from OKX:", error);
    return null;
  }
}

// Fetch ETH price from Coinbase
async function getETHPriceFromCoinbase(): Promise<number | null> {
  try {
    console.log("Fetching ETH price from Coinbase...");
    const response = await fetch(
      "https://api.coinbase.com/v2/prices/ETH-USD/spot",
    );
    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.status}`);
    }
    const data = await response.json();
    const price = parseFloat(data.data.amount);
    console.log(`Coinbase ETH Price: $${price}`);
    return price;
  } catch (error) {
    console.error("Error fetching ETH price from Coinbase:", error);
    return null;
  }
}

// Generic price fetching function
async function getCryptoPriceFromSources(
  okxFetcher: () => Promise<number | null>,
  coinbaseFetcher: () => Promise<number | null>,
  cryptoName: string
): Promise<number | null> {
  try {
    console.log(`Fetching ${cryptoName} price from multiple sources...`);
    
    const [okxPrice, coinbasePrice] = await Promise.all([
      okxFetcher(),
      coinbaseFetcher(),
    ]);

    if (okxPrice === null && coinbasePrice === null) {
      throw new Error(`Failed to fetch ${cryptoName} price from both sources`);
    }
    if (okxPrice === null) {
      console.log(`Using Coinbase ${cryptoName} price only`);
      return Math.round(coinbasePrice! * 100);
    }
    if (coinbasePrice === null) {
      console.log(`Using OKX ${cryptoName} price only`);
      return Math.round(okxPrice * 100);
    }

    const averagePrice = Math.round(((okxPrice + coinbasePrice) / 2) * 100);
    console.log(
      `Average ${cryptoName} Price: $${(averagePrice / 100).toFixed(2)} (OKX: $${okxPrice}, Coinbase: $${coinbasePrice})`,
    );
    return averagePrice;
  } catch (error) {
    console.error(`Error fetching ${cryptoName} price:`, error);
    return null;
  }
}

// Export specific price functions
export async function getEthereumPriceUSD(): Promise<number | null> {
  return getCryptoPriceFromSources(getETHPriceFromOKX, getETHPriceFromCoinbase, "ETH");
}

export async function getSolanaPriceUSD(): Promise<number | null> {
  return getCryptoPriceFromSources(getSOLPriceFromOKX, getSOLPriceFromCoinbase, "SOL");
}

export async function getCardanoPriceUSD(): Promise<number | null> {
  return getCryptoPriceFromSources(getADAPriceFromOKX, getADAPriceFromCoinbase, "ADA");
}

// Type definitions for supported cryptocurrencies
export type SupportedCrypto = 'ETH' | 'SOL' | 'ADA';

// Generic price fetcher by crypto type
export async function getCryptoPriceUSD(crypto: SupportedCrypto): Promise<number | null> {
  switch (crypto) {
    case 'ETH':
      return getEthereumPriceUSD();
    case 'SOL':
      return getSolanaPriceUSD();
    case 'ADA':
      return getCardanoPriceUSD();
    default:
      throw new Error(`Unsupported cryptocurrency: ${crypto}`);
  }
}