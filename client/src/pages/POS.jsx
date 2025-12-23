import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Card, Badge, message, Form, Button } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';
import { productService, salesService, customerService, variantService } from '../services';
import { formatCurrency } from '../utils/format';
import { getImageUrl } from '../utils/api-config';
import { usePOSOrders } from './POS/pos.hooks';
import { calculateTotalsForCart, isSameCartItem, getCartItemKey } from './POS/pos.utils';
import { LABELS, DEFAULT_BULK_UNIT, DEFAULT_BULK_QUANTITY } from './POS/pos.constants';
import OrderTabs from '../components/pos/OrderTabs';
import ProductSearch from '../components/pos/ProductSearch';
import CartTable from '../components/pos/CartTable';
import PaymentPanel from '../components/pos/PaymentPanel';
import BulkItemModal from '../components/pos/BulkItemModal';
import VariantModal from '../components/pos/VariantModal';
import CustomerModal from '../components/pos/CustomerModal';
import DraftOrdersModal from '../components/pos/DraftOrdersModal';

const POS = () => {
  const [searchCode, setSearchCode] = useState('');
  const [customers, setCustomers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [searchOptions, setSearchOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bulkItemModalVisible, setBulkItemModalVisible] = useState(false);
  const [bulkItemProduct, setBulkItemProduct] = useState(null);
  const [bulkItemQuantity, setBulkItemQuantity] = useState(DEFAULT_BULK_QUANTITY);
  const [bulkItemUnit, setBulkItemUnit] = useState(DEFAULT_BULK_UNIT);
  const [customerModalVisible, setCustomerModalVisible] = useState(false);
  const [customerForm] = Form.useForm();
  
  // Variant selection
  const [variantModalVisible, setVariantModalVisible] = useState(false);
  const [selectedProductForVariant, setSelectedProductForVariant] = useState(null);
  const [productVariants, setProductVariants] = useState([]);
  
  // Draft orders modal
  const [draftOrdersModalVisible, setDraftOrdersModalVisible] = useState(false);

  // Use custom hook for orders management
  const {
    orders,
    activeOrderId,
    setActiveOrderId,
    activeOrder,
    cart,
    selectedCustomer,
    paymentMethod,
    tempPaidAmount,
    checkoutModalVisible,
    getActiveOrder,
    updateActiveOrder,
    handleAddOrder,
    handleRemoveOrder,
    loadDraftOrder,
    saveDraftOrder,
  } = usePOSOrders();

  // ============ Effects ============
  useEffect(() => {
    loadCustomers();
    loadAllProducts();
  }, []);

  // ============ Data Loading ============
  const loadCustomers = async () => {
    try {
      const data = await customerService.getCustomers();
      setCustomers(data);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const loadAllProducts = async () => {
    try {
      const data = await productService.getProducts({ limit: 1000, active: 'true' });
      setAllProducts(data.products || []);
      updateSearchOptions('');
    } catch (error) {
      console.error('Error loading products:', error);
    }
  };

  // ============ Product Search ============
  const updateSearchOptions = useCallback((keyword) => {
    const renderProductOption = (product) => ({
      label: (
        <div style={{ 
          display: 'flex', 
          gap: 12, 
          alignItems: 'center', 
          padding: '12px 8px',
          borderBottom: '1px solid #f0f0f0',
          transition: 'background 0.2s'
        }}>
          {product.image_url ? (
            <img 
              src={getImageUrl(product.image_url)} 
              alt={product.name} 
              style={{ 
                width: 60, 
                height: 60, 
                objectFit: 'cover', 
                borderRadius: 8,
                border: '2px solid #f0f0f0'
              }} 
            />
          ) : (
            <div style={{ 
              width: 60, 
              height: 60, 
              backgroundColor: '#f0f0f0', 
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24
            }}>📦</div>
          )}
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{product.name}</div>
            <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>
              <span style={{ 
                background: '#f0f0f0', 
                padding: '2px 8px', 
                borderRadius: 4,
                marginRight: 8
              }}>SKU: {product.sku}</span>
              <span style={{ 
                background: product.stock_quantity > 0 ? '#e6f7ff' : '#fff1f0',
                color: product.stock_quantity > 0 ? '#1890ff' : '#ff4d4f',
                padding: '2px 8px', 
                borderRadius: 4
              }}>Tồn: {product.stock_quantity}</span>
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#52c41a' }}>
              {formatCurrency(product.price_sell)}
            </div>
          </div>
        </div>
      ),
      value: JSON.stringify(product),
      product: product
    });

    if (!keyword.trim()) {
      const options = allProducts.map(product => renderProductOption(product));
      setSearchOptions(options);
    } else {
      const searchLower = keyword.toLowerCase();
      const filtered = allProducts.filter(product =>
        product.name?.toLowerCase().includes(searchLower) ||
        product.sku?.toLowerCase().includes(searchLower) ||
        product.barcode?.toLowerCase().includes(searchLower)
      );
      const options = filtered.map(product => renderProductOption(product));
      setSearchOptions(options);
    }
  }, [allProducts]);

  // ============ Customer Management ============
  const handleAddCustomer = async (values) => {
    try {
      setLoading(true);
      const payload = {
        ...values,
        code: values.phone || `KH-${Date.now()}`,
      };
      const newCustomer = await customerService.createCustomer(payload);
      message.success('Đã thêm khách hàng thành công');
      await loadCustomers();
      updateActiveOrder({ selectedCustomer: newCustomer.id });
      setCustomerModalVisible(false);
      customerForm.resetFields();
    } catch (error) {
      message.error(error.message || 'Lỗi thêm khách hàng');
    } finally {
      setLoading(false);
    }
  };

  // ============ Cart Management ============
  const addToCart = (product, bulkData = null) => {
    const order = getActiveOrder();
    if (!order) return;

    if (bulkData) {
      const { unit, quantity } = bulkData;
      const unitLength = product.unit_length || 1;
      const bulkTotalPrice = unit === 'cây' 
        ? product.price_sell * quantity 
        : product.price_sell * (quantity / unitLength);
      
      const cartItem = {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        price: product.price_sell,
        quantity: 1,
        bulkUnit: unit,
        bulkQuantity: quantity,
        bulkTotalPrice,
        vatPercent: product.vat_percent ?? 0,
        discountPercent: 0,
        imageUrl: product.image_url,
        stockQuantity: product.stock_quantity || 0,
        isBulk: true,
        uniqueId: `bulk-${product.id}-${Date.now()}-${Math.random()}`,
      };
      const newCart = [...order.cart, cartItem];
      const newTotals = calculateTotalsForCart(newCart, order.discount || 0);
      updateActiveOrder({ cart: newCart, tempPaidAmount: newTotals.total });
      message.success(`Đã thêm ${quantity}${unit} ${product.name} vào giỏ`);
      return;
    }
    const newItem = {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      price: product.price_sell,
      quantity: 1,
      vatPercent: product.vat_percent ?? 0,
      discountPercent: 0,
      imageUrl: product.image_url,
      stockQuantity: product.stock_quantity || 0,
      isBulk: false,
      variantId: null,
    };
    const existingItem = order.cart.find(item => isSameCartItem(item, newItem));
    if (existingItem) {
      const newCart = order.cart.map(item =>
        isSameCartItem(item, newItem)
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
      const newTotals = calculateTotalsForCart(newCart, order.discount || 0);
      updateActiveOrder({
        cart: newCart,
        tempPaidAmount: newTotals.total
      });
    } else {
      const newCart = [...order.cart, newItem];
      const newTotals = calculateTotalsForCart(newCart, order.discount || 0);
      updateActiveOrder({
        cart: newCart,
        tempPaidAmount: newTotals.total
      });
    }
    message.success(`Đã thêm ${product.name} vào giỏ`);
  };

  const handleProductSelect = async (value) => {
    try {
      const product = JSON.parse(value);
      
      // Check if product has variants
      if (product.has_variants) {
        setSelectedProductForVariant(product);
        const variants = await variantService.getProductVariants(product.id);
        setProductVariants(variants.filter(v => v.is_active));
        setVariantModalVisible(true);
        setSearchCode('');
        updateSearchOptions('');
        return;
      }
      
      if (product.unit_length && product.unit_length > 0) {
        setBulkItemProduct(product);
        setBulkItemModalVisible(true);
      } else {
        addToCart(product);
      }
      setSearchCode('');
      updateSearchOptions('');
    } catch (error) {
      console.error('Error parsing product:', error);
    }
  };

  const handleSelectVariant = (variant) => {
    const order = getActiveOrder();
    if (!order) return;

    const cartItem = {
      productId: selectedProductForVariant.id,
      variantId: variant.id,
      sku: variant.sku,
      name: `${selectedProductForVariant.name} - ${variant.variant_name}`,
      price: Number(variant.price_sell),
      quantity: 1,
      vatPercent: selectedProductForVariant.vat_percent || 0,
      discountPercent: 0,
      imageUrl: selectedProductForVariant.image_url,
      stockQuantity: variant.stock_quantity || 0,
      isVariant: true,
      isBulk: false
    };

    // Check if this variant already exists in cart
    const existingItem = order.cart.find(item => isSameCartItem(item, cartItem));
    
    if (existingItem) {
      // Update quantity if variant already exists
      const newCart = order.cart.map(item =>
        isSameCartItem(item, cartItem)
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
      const totals = calculateTotalsForCart(newCart, order.discount || 0);
      updateActiveOrder({
        cart: newCart,
        tempPaidAmount: totals.total
      });
      message.success(`Đã cập nhật số lượng ${cartItem.name}`);
    } else {
      // Add new variant to cart
      const newCart = [...order.cart, cartItem];
      const totals = calculateTotalsForCart(newCart, order.discount || 0);
      updateActiveOrder({
        cart: newCart,
        tempPaidAmount: totals.total
      });
      message.success(`Đã thêm ${cartItem.name} vào giỏ`);
    }

    setVariantModalVisible(false);
  };

  const handleBarcodeSearchError = (error) => {
    message.error(error.response?.data?.message || 'Không tìm thấy sản phẩm');
  };

  // ============ Cart Operations ============
  const updateQuantity = (itemKey, quantity, isBulk = false) => {
    const order = getActiveOrder();
    if (!order) return;

    if (quantity <= 0) {
      removeFromCart(itemKey);
    } else {
      const newCart = order.cart.map(item => {
        const currentKey = getCartItemKey(item);
        if (currentKey === itemKey && item.isBulk === isBulk) {
          return { ...item, quantity };
        }
        return item;
      });
      const newTotals = calculateTotalsForCart(newCart, order.discount || 0);
      updateActiveOrder({
        cart: newCart,
        tempPaidAmount: newTotals.total
      });
    }
  };

  const removeFromCart = (itemKey) => {
    const order = getActiveOrder();
    if (!order) return;

    const newCart = order.cart.filter(item => {
      const currentKey = getCartItemKey(item);
      return currentKey !== itemKey;
    });
    const newTotals = calculateTotalsForCart(newCart, order.discount || 0);
    updateActiveOrder({
      cart: newCart,
      tempPaidAmount: newTotals.total
    });
  };

  // ============ Calculation & Checkout ============
  const calculateTotals = useMemo(() => {
    const order = getActiveOrder();
    const cart = order?.cart || [];
    const discount = order?.discount || 0;
    return calculateTotalsForCart(cart, discount);
  }, [getActiveOrder, calculateTotalsForCart]);

  const confirmCheckout = async () => {
    const order = getActiveOrder();
    if (!order) return;

    const totals = calculateTotals;
    setLoading(true);
    try {
      // Format cart items for API
      const formattedItems = order.cart.map(item => ({
        productId: item.productId,
        variantId: item.variantId || undefined,
        quantity: item.quantity,
        price: item.price,
        discountPercent: item.discountPercent || 0,
        vatPercent: item.vatPercent || 0
      }));

      let result;
      
      // If order is a draft (has serverId), update and complete it
      if (order.serverId) {
        // First update the draft with latest data
        await saveDraftOrder(order);
        // Then complete it
        result = await salesService.completeDraftOrder(order.serverId, {
          paymentMethod: order.paymentMethod,
          paidAmount: order.tempPaidAmount ?? totals.total,
        });
        message.success('Đã hoàn thành đơn hàng thành công!');
      } else {
        // Create new completed order
        const saleData = {
          customerId: order.selectedCustomer?.id || null,
          items: formattedItems,
          discountPercent: order.discount,
          paymentMethod: order.paymentMethod,
          paidAmount: order.tempPaidAmount ?? totals.total,
        };
        result = await salesService.createSale(saleData);
        message.success('Đã tạo đơn hàng thành công!');
      }
      
      updateActiveOrder({
        cart: [],
        discount: 0,
        tempPaidAmount: 0,
        selectedCustomer: null,
        checkoutModalVisible: false,
        serverId: undefined, // Clear serverId for new order
      });
      
      printInvoice(result);
    } catch (error) {
      console.error('❌ Checkout Error:', error);
      message.error(error.response?.data?.message || error.message || 'Lỗi thanh toán');
    } finally {
      setLoading(false);
    }
  };

  const printInvoice = (order) => {
    // TODO: Implement print functionality
    message.info('Chức năng in hóa đơn đang phát triển');
  };

  // ============ Handlers ============
  const handleBulkItemOk = () => {
    if (bulkItemProduct) {
      addToCart(bulkItemProduct, {
        unit: bulkItemUnit,
        quantity: bulkItemQuantity
      });
      setBulkItemModalVisible(false);
      setBulkItemProduct(null);
      setBulkItemQuantity(DEFAULT_BULK_QUANTITY);
      setBulkItemUnit(DEFAULT_BULK_UNIT);
    }
  };

  const handleBulkItemCancel = () => {
    setBulkItemModalVisible(false);
    setBulkItemProduct(null);
    setBulkItemQuantity(DEFAULT_BULK_QUANTITY);
    setBulkItemUnit(DEFAULT_BULK_UNIT);
  };

  const handleCustomerModalCancel = () => {
    setCustomerModalVisible(false);
    customerForm.resetFields();
  };

  const handleCancelOrder = () => {
    updateActiveOrder({
      cart: [],
      discount: 0,
      selectedCustomer: null,
      tempPaidAmount: 0,
    });
  };

  const handleHoldOrder = async () => {
    const order = getActiveOrder();
    if (!order || order.cart.length === 0) {
      message.warning('Giỏ hàng trống, không thể giữ đơn');
      return;
    }

    try {
      setLoading(true);
      await saveDraftOrder(order);
      message.success('Đã lưu đơn tạm thành công!');
    } catch (error) {
      console.error('Error holding order:', error);
      message.error(error.response?.data?.message || 'Lỗi lưu đơn tạm');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pos-container" style={{ padding: '0px', backgroundColor: '#f7f9fd' }}>
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#0b1523' }}>{LABELS.POS_TITLE}</h2>
        </div>
        <Button
          style={{ width: '200px' }}
          type="primary"
          icon={<FileTextOutlined />}
          onClick={() => setDraftOrdersModalVisible(true)}
        >
          Đơn tạm
        </Button>
      </div>
      
      <OrderTabs
        orders={orders}
        activeOrderId={activeOrderId}
        onActiveOrderChange={setActiveOrderId}
        onAddOrder={handleAddOrder}
        onRemoveOrder={handleRemoveOrder}
      />

      <Row gutter={16}>
        <Col span={17}>
          <Card 
            title={
              <span style={{ fontSize: 18, fontWeight: 600, color: '#0b1523' }}>
                {LABELS.CART_TITLE} <Badge count={cart.length} style={{ backgroundColor: 'rgb(49, 120, 220)', marginLeft: 8 }} />
              </span>
            }
            style={{ borderRadius: 12, border: '1px solid #e6eef0'}}
          >
            <ProductSearch
              searchCode={searchCode}
              setSearchCode={setSearchCode}
              searchOptions={searchOptions}
              updateSearchOptions={updateSearchOptions}
              allProducts={allProducts}
              loading={loading}
              onProductSelect={handleProductSelect}
              onBarcodeSearch={handleBarcodeSearchError}
              variantService={variantService}
              productService={productService}
              setSelectedProductForVariant={setSelectedProductForVariant}
              setProductVariants={setProductVariants}
              setVariantModalVisible={setVariantModalVisible}
              setBulkItemProduct={setBulkItemProduct}
              setBulkItemModalVisible={setBulkItemModalVisible}
              addToCart={addToCart}
              loadAllProducts={loadAllProducts}
            />

            <CartTable
              cart={cart}
              updateQuantity={updateQuantity}
              removeFromCart={removeFromCart}
            />
          </Card>
        </Col>

        <Col span={7}>
          <PaymentPanel
            customers={customers}
            selectedCustomer={selectedCustomer}
            onCustomerChange={(val) => updateActiveOrder({ selectedCustomer: val })}
            onAddCustomer={() => setCustomerModalVisible(true)}
            totals={calculateTotals}
            tempPaidAmount={tempPaidAmount}
            onPaidAmountChange={(val) => updateActiveOrder({ tempPaidAmount: val })}
            paymentMethod={paymentMethod}
            onPaymentMethodChange={(method) => updateActiveOrder({ paymentMethod: method })}
            cart={cart}
            loading={loading}
            onConfirmCheckout={confirmCheckout}
            onHoldOrder={handleHoldOrder}
            onCancelOrder={handleCancelOrder}
          />
        </Col>
      </Row>

      <BulkItemModal
        visible={bulkItemModalVisible}
        product={bulkItemProduct}
        bulkQuantity={bulkItemQuantity}
        bulkUnit={bulkItemUnit}
        onQuantityChange={setBulkItemQuantity}
        onUnitChange={setBulkItemUnit}
        onOk={handleBulkItemOk}
        onCancel={handleBulkItemCancel}
      />

      <VariantModal
        visible={variantModalVisible}
        product={selectedProductForVariant}
        variants={productVariants}
        onSelectVariant={handleSelectVariant}
        onCancel={() => setVariantModalVisible(false)}
      />

      <CustomerModal
        visible={customerModalVisible}
        form={customerForm}
        loading={loading}
        onOk={handleAddCustomer}
        onCancel={handleCustomerModalCancel}
      />

      <DraftOrdersModal
        visible={draftOrdersModalVisible}
        onClose={() => setDraftOrdersModalVisible(false)}
        onLoadDraft={loadDraftOrder}
      />
    </div>
  );
};

export default POS;
