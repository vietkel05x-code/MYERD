/**
 * Check if two cart items are the same
 */
export const isSameCartItem = (item1, item2) => {
  if (item1.isBulk || item2.isBulk) return false;
  if (item1.productId !== item2.productId) return false;
  // For variants, both must have the same variantId (or both null/undefined)
  const variantId1 = item1.variantId || null;
  const variantId2 = item2.variantId || null;
  return variantId1 === variantId2;
};

/**
 * Generate unique key for cart item
 */
export const getCartItemKey = (item) => {
  if (item.isBulk) {
    // For bulk items, use uniqueId if available, otherwise generate from productId
    return item.uniqueId || `bulk-${item.productId}-${item.bulkUnit || 'default'}`;
  }
  // For regular items and variants, use productId + variantId combination
  return item.variantId ? `${item.productId}-${item.variantId}` : `${item.productId}`;
};

/**
 * Calculate totals for cart
 */
export const calculateTotalsForCart = (cart, discount = 0) => {
  const subtotal = cart.reduce((sum, item) => {
    const itemTotal = item.isBulk ? item.bulkTotalPrice : item.price * item.quantity;
    const itemDiscount = itemTotal * (item.discountPercent / 100);
    return sum + (itemTotal - itemDiscount);
  }, 0);

  const discountAmount = subtotal * (discount / 100);
  const afterDiscount = subtotal - discountAmount;
  
  const totalVat = cart.reduce((sum, item) => {
    const itemTotal = item.isBulk ? item.bulkTotalPrice : item.price * item.quantity;
    const itemDiscount = itemTotal * (item.discountPercent / 100);
    const itemAfterDiscount = itemTotal - itemDiscount;
    return sum + (itemAfterDiscount * (item.vatPercent || 0) / 100);
  }, 0);
  
  const vatAmount = totalVat * (100 - discount) / 100;
  const total = afterDiscount + vatAmount;

  return { subtotal, discountAmount, vatAmount, total };
};

/**
 * Create a new order object
 */
export const createOrder = (displayNumber) => ({
  id: `order-${Date.now()}-${displayNumber}`,
  displayNumber: displayNumber,
  name: `Hóa đơn ${displayNumber}`,
  cart: [],
  discount: 0,
  paymentMethod: 'cash',
  selectedCustomer: null,
  tempPaidAmount: 0,
  checkoutModalVisible: false,
});

/**
 * Find smallest available order number
 */
export const findSmallestAvailableNumber = (orders) => {
  const usedNumbers = orders.map(o => o.displayNumber).sort((a, b) => a - b);
  for (let i = 1; i <= usedNumbers.length + 1; i++) {
    if (!usedNumbers.includes(i)) {
      return i;
    }
  }
  return 1;
};

