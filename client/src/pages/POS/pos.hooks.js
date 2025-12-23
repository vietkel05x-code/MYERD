import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createOrder, findSmallestAvailableNumber } from './pos.utils';
import { salesService } from '../../services';
import { message } from 'antd';

/**
 * Convert server draft order to local order format
 */
const serverDraftToLocalOrder = (serverDraft, displayNumber) => {
  return {
    id: `server-${serverDraft.id}`,
    serverId: serverDraft.id,
    displayNumber: displayNumber,
    name: `Hóa đơn ${displayNumber}`,
    cart: (serverDraft.items || []).map(item => ({
      productId: item.product_id,
      variantId: item.variant_id || null,
      sku: item.sku || '',
      name: item.display_name || item.product_name || '',
      quantity: item.quantity,
      price: parseFloat(item.price),
      discountPercent: parseFloat(item.discount_percent || 0),
      vatPercent: parseFloat(item.vat_percent || 0),
      imageUrl: item.image_url || null,
      stockQuantity: parseInt(item.stock_quantity || 0),
      isBulk: item.is_bulk || false,
      isVariant: !!item.variant_id,
    })),
    discount: parseFloat(serverDraft.discount_percent || 0),
    paymentMethod: serverDraft.payment_method || 'cash',
    selectedCustomer: serverDraft.customer_id ? {
      id: serverDraft.customer_id,
      name: serverDraft.customer_name
    } : null,
    tempPaidAmount: parseFloat(serverDraft.paid_amount || 0),
    checkoutModalVisible: false,
  };
};

/**
 * Convert local order to server draft format
 */
const localOrderToServerDraft = (localOrder) => {
  return {
    id: localOrder.serverId, // If exists, update; otherwise create new
    customerId: localOrder.selectedCustomer?.id || null,
    items: localOrder.cart.map(item => ({
      productId: item.productId,
      variantId: item.variantId || null,
      quantity: item.quantity,
      price: item.price,
      discountPercent: item.discountPercent || 0,
      vatPercent: item.vatPercent || 0,
    })),
    discountPercent: localOrder.discount || 0,
    paymentMethod: localOrder.paymentMethod || 'cash',
    notes: '',
    invoiceType: 'retail',
  };
};

/**
 * Custom hook for managing POS orders and cart state
 */
export const usePOSOrders = () => {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [activeOrderId, setActiveOrderId] = useState(null);
  const isInitializedRef = useRef(false);

  // Load draft orders from server on mount
  useEffect(() => {
    const loadDraftOrders = async () => {
      try {
        setLoading(true);
        const serverDrafts = await salesService.getDraftOrders();
        
        // Convert server drafts to local orders
        const serverOrders = serverDrafts.map((draft, idx) => 
          serverDraftToLocalOrder(draft, idx + 1)
        );

        // Always create at least one new local order for current session
        const newLocalOrder = createOrder(serverOrders.length + 1);
        const allOrders = [...serverOrders, newLocalOrder];

        setOrders(allOrders);
        
        // Try to restore activeOrderId from localStorage, otherwise use new order
        const savedActiveId = localStorage.getItem('pos_activeOrderId');
        if (savedActiveId && allOrders.find(o => o.id === savedActiveId)) {
          setActiveOrderId(savedActiveId);
        } else {
          setActiveOrderId(newLocalOrder.id);
        }

        isInitializedRef.current = true;
      } catch (error) {
        console.error('Error loading draft orders:', error);
        // Fallback: create new local order
        const newOrder = createOrder(1);
        setOrders([newOrder]);
        setActiveOrderId(newOrder.id);
        isInitializedRef.current = true;
      } finally {
        setLoading(false);
      }
    };

    loadDraftOrders();
  }, []);

  // Save draft order to server (manual save via button)
  const saveDraftOrder = useCallback(async (order) => {
    try {
      const draftData = localOrderToServerDraft(order);
      const savedDraft = await salesService.saveDraftOrder(draftData);
      
      // Update order with server ID
      setOrders(prev => prev.map(o => 
        o.id === order.id 
          ? { ...o, serverId: savedDraft.id, id: `server-${savedDraft.id}` }
          : o
      ));
      
      return savedDraft;
    } catch (error) {
      console.error('Error saving draft order:', error);
      throw error;
    }
  }, []);

  // Persist activeOrderId to localStorage (for session persistence)
  // Note: Draft orders are saved to server, not localStorage
  useEffect(() => {
    if (!isInitializedRef.current || !activeOrderId) return;
    localStorage.setItem('pos_activeOrderId', activeOrderId);
  }, [activeOrderId]);

  // Get active order
  const getActiveOrder = useCallback(() => {
    return orders.find(o => o.id === activeOrderId) || orders[0];
  }, [orders, activeOrderId]);

  // Update active order
  const updateActiveOrder = useCallback((updater) => {
    setOrders((prev) => prev.map((order) => {
      if (order.id !== activeOrderId) return order;
      return typeof updater === 'function' ? updater(order) : { ...order, ...updater };
    }));
  }, [activeOrderId]);

  // Add new order
  const handleAddOrder = useCallback(() => {
    const nextNumber = findSmallestAvailableNumber(orders);
    const newOrder = createOrder(nextNumber);
    setOrders((prev) => [...prev, newOrder]);
    setActiveOrderId(newOrder.id);
  }, [orders]);

  // Remove order (only from local state, draft orders on server are preserved)
  const handleRemoveOrder = useCallback((targetKey) => {
    setOrders((prev) => {
      if (prev.length === 1) return prev;
      const filtered = prev.filter((o) => o.id !== targetKey);
      if (activeOrderId === targetKey && filtered.length) {
        setActiveOrderId(filtered[0].id);
      }
      return filtered;
    });
  }, [activeOrderId]);

  // Load draft order from server
  const loadDraftOrder = useCallback(async (serverId) => {
    try {
      // Check if this draft order already exists in tabs
      const existingOrder = orders.find(o => o.serverId === serverId);
      
      if (existingOrder) {
        // If already exists, refresh data from server and switch to that tab
        const draft = await salesService.getSaleById(serverId);
        const updatedOrder = serverDraftToLocalOrder(draft, existingOrder.displayNumber);
        setOrders((prev) => prev.map(o => 
          o.id === existingOrder.id ? updatedOrder : o
        ));
        setActiveOrderId(existingOrder.id);
        message.info('Đã cập nhật đơn tạm');
        return;
      }

      // If not exists, load from server and create new tab
      const draft = await salesService.getSaleById(serverId);
      const nextNumber = findSmallestAvailableNumber(orders);
      const newOrder = serverDraftToLocalOrder(draft, nextNumber);
      setOrders((prev) => [...prev, newOrder]);
      setActiveOrderId(newOrder.id);
      message.success('Đã tải đơn tạm');
    } catch (error) {
      console.error('Error loading draft order:', error);
      message.error('Lỗi tải đơn tạm');
    }
  }, [orders]);

  // Memoized active order
  const activeOrder = useMemo(() => getActiveOrder(), [getActiveOrder]);

  // Memoized cart
  const cart = useMemo(() => activeOrder?.cart || [], [activeOrder]);

  // Memoized selected customer
  const selectedCustomer = useMemo(() => activeOrder?.selectedCustomer || null, [activeOrder]);

  // Memoized payment method
  const paymentMethod = useMemo(() => activeOrder?.paymentMethod || 'cash', [activeOrder]);

  // Memoized temp paid amount
  const tempPaidAmount = useMemo(() => activeOrder?.tempPaidAmount || 0, [activeOrder]);

  // Memoized checkout modal visible
  const checkoutModalVisible = useMemo(() => activeOrder?.checkoutModalVisible || false, [activeOrder]);

  return {
    orders,
    activeOrderId,
    setActiveOrderId,
    activeOrder,
    cart,
    selectedCustomer,
    paymentMethod,
    tempPaidAmount,
    checkoutModalVisible,
    loading,
    getActiveOrder,
    updateActiveOrder,
    handleAddOrder,
    handleRemoveOrder,
    loadDraftOrder,
    saveDraftOrder,
  };
};

