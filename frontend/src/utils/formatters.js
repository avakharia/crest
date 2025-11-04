// A helper to check for invalid values (null, undefined, '-', or empty)
function isValid(value) {
    return value !== null && value !== undefined && value !== '-' && value !== '';
}

/**
 * Formats a large number into a compact, currency-like string (e.g., $110.4M, $2.47B).
 * Uses the modern Intl.NumberFormat 'compact' notation.
 */
export function formatMarketCap(value) {
    if (!isValid(value)) return null;
    const numericValue = Number(value);
    if (isNaN(numericValue)) return null;

    const formatted = new Intl.NumberFormat('en-US', {
        notation: 'compact',
        compactDisplay: 'short',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(numericValue);

    return `$${formatted}`;
}

/**
 * Formats a number into a standard US currency string (e.g., $45.50).
 */
export function formatCurrency(value) {
    if (!isValid(value)) return null;
    const numericValue = Number(value);
    if (isNaN(numericValue)) return null;

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(numericValue);
}

/**
 * Formats a number to always show two decimal places.
 */
export function formatDecimal(value) {
    if (!isValid(value)) return null;
    const numericValue = Number(value);
    if (isNaN(numericValue)) return null;

    return numericValue.toFixed(2);
}

/**
 * Formats a number with comma separators for thousands (e.g., 1,234,567).
 */
export function formatNumberWithCommas(value) {
    if (!isValid(value)) return null;
    const numericValue = Number(value);
    if (isNaN(numericValue)) return null;

    return new Intl.NumberFormat('en-US').format(numericValue);
}

/**
 * Formats a value as a percentage. Assumes the value is already in percentage form
 * (e.g., "5.25") and just adds the '%' sign if missing.
 */
export function formatPercentage(value) {
    if (!isValid(value)) return null;

    const stringValue = String(value);
    // If the value already includes a '%', return it as is.
    if (stringValue.includes('%')) {
        return stringValue;
    }
    // Otherwise, append the '%' sign.
    return `${(stringValue * 100).toFixed(2)}%`;
}