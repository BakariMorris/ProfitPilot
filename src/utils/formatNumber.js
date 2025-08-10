/**
 * Number formatting utilities for better display of large numbers
 */

/**
 * Format a number with commas for thousands separator
 * @param {number|string} num - The number to format
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted number with commas
 */
export function formatNumber(num, decimals = 2) {
  if (num === null || num === undefined || num === '') {
    return '0';
  }

  const number = typeof num === 'string' ? parseFloat(num) : num;
  
  if (isNaN(number)) {
    return '0';
  }

  return number.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

/**
 * Format a currency amount with commas and currency symbol
 * @param {number|string} amount - The amount to format
 * @param {string} currency - Currency symbol (default: '$')
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount, currency = '$', decimals = 2) {
  const formattedAmount = formatNumber(amount, decimals);
  return `${currency}${formattedAmount}`;
}

/**
 * Format a crypto amount with commas and token symbol
 * @param {number|string} amount - The amount to format
 * @param {string} token - Token symbol (default: '')
 * @param {number} decimals - Number of decimal places (default: 6 for crypto)
 * @returns {string} Formatted crypto string
 */
export function formatCrypto(amount, token = '', decimals = 6) {
  const formattedAmount = formatNumber(amount, decimals);
  return token ? `${formattedAmount} ${token}` : formattedAmount;
}

/**
 * Format a balance with appropriate decimal places based on size
 * @param {number|string} balance - The balance to format
 * @param {string} token - Token symbol
 * @returns {string} Formatted balance string
 */
export function formatBalance(balance, token = '') {
  const number = typeof balance === 'string' ? parseFloat(balance) : balance;
  
  if (isNaN(number)) {
    return token ? `0 ${token}` : '0';
  }

  // Use more decimals for small amounts, fewer for large amounts
  let decimals;
  if (number >= 1000000) {
    decimals = 0; // Millions and above: no decimals
  } else if (number >= 10000) {
    decimals = 2; // Tens of thousands: 2 decimals
  } else if (number >= 1) {
    decimals = 4; // Above 1: 4 decimals
  } else {
    decimals = 6; // Below 1: 6 decimals for precision
  }

  const formattedAmount = formatNumber(number, decimals);
  return token ? `${formattedAmount} ${token}` : formattedAmount;
}

/**
 * Format a percentage with appropriate precision
 * @param {number|string} percentage - The percentage to format
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted percentage string
 */
export function formatPercentage(percentage, decimals = 2) {
  const number = typeof percentage === 'string' ? parseFloat(percentage) : percentage;
  
  if (isNaN(number)) {
    return '0%';
  }

  return `${formatNumber(number, decimals)}%`;
}

/**
 * Format large numbers with K, M, B suffixes
 * @param {number|string} num - The number to format
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} Formatted number with suffix
 */
export function formatCompact(num, decimals = 1) {
  const number = typeof num === 'string' ? parseFloat(num) : num;
  
  if (isNaN(number)) {
    return '0';
  }

  if (Math.abs(number) >= 1e9) {
    return `${formatNumber(number / 1e9, decimals)}B`;
  }
  
  if (Math.abs(number) >= 1e6) {
    return `${formatNumber(number / 1e6, decimals)}M`;
  }
  
  if (Math.abs(number) >= 1e3) {
    return `${formatNumber(number / 1e3, decimals)}K`;
  }
  
  return formatNumber(number, decimals);
}

/**
 * Format a number for display in transaction previews
 * @param {number|string} amount - The amount to format
 * @param {string} asset - Asset symbol
 * @returns {string} Formatted transaction amount
 */
export function formatTransactionAmount(amount, asset = '') {
  const number = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(number)) {
    return asset ? `0 ${asset}` : '0';
  }

  // For transaction amounts, use appropriate precision
  const decimals = number < 1 ? 6 : number < 1000 ? 4 : 2;
  const formattedAmount = formatNumber(number, decimals);
  
  return asset ? `${formattedAmount} ${asset}` : formattedAmount;
}