// Format number with space separator (1000 -> 1 000)
export const formatMoney = (value) => {
  if (!value && value !== 0) return '0';
  // Remove decimal part and format
  const intValue = Math.floor(Number(value));
  return intValue.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

// Format currency (1000 -> 1 000 đ) - no line break
export const formatCurrency = (value) => {
  return `${formatMoney(value)}\u00A0`; // \u00A0 is non-breaking space
};

// Parse formatted money back to number
export const parseMoney = (value) => {
  if (!value) return 0;
  return Number(value.toString().replace(/\s/g, '').replace(/đ/g, ''));
};
