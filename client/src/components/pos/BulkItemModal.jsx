import React from 'react';
import { Modal, Select, InputNumber } from 'antd';
import { formatCurrency } from '../../utils/format';
import { LABELS, BULK_UNITS, DEFAULT_BULK_UNIT, DEFAULT_BULK_QUANTITY } from '../../pages/POS/pos.constants';

const BulkItemModal = ({
  visible,
  product,
  bulkQuantity,
  bulkUnit,
  onQuantityChange,
  onUnitChange,
  onOk,
  onCancel,
}) => {
  const calculatePrice = () => {
    if (!product) return 0;
    return bulkUnit === 'cây' 
      ? product.price_sell * bulkQuantity 
      : product.price_sell * (bulkQuantity / (product.unit_length || 1));
  };

  return (
    <Modal
      title={`Mua ${product?.name}`}
      open={visible}
      onOk={onOk}
      onCancel={onCancel}
      width={400}
    >
      <div style={{ marginBottom: 16 }}>
        <label style={{ fontWeight: 600 }}>{LABELS.BUY_BY}</label>
        <Select
          value={bulkUnit}
          onChange={onUnitChange}
          style={{ width: '100%', marginTop: 8 }}
          options={BULK_UNITS}
        />
      </div>
      <div>
        <label style={{ fontWeight: 600 }}>{LABELS.QUANTITY}</label>
        <InputNumber
          min={bulkUnit === 'cây' ? 1 : 0.01}
          step={bulkUnit === 'cây' ? 1 : 0.1}
          value={bulkQuantity}
          onChange={onQuantityChange}
          style={{ width: '100%', marginTop: 8 }}
          size="large"
        />
        <div style={{ marginTop: 12, padding: 12, background: '#f7f9fd', borderRadius: 8 }}>
          <div style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>
            {LABELS.PRICE_CALC}: {bulkUnit === 'cây' ? LABELS.FULL_PRICE : LABELS.PARTIAL_PRICE}
          </div>
          <div style={{ fontSize: 16, fontWeight: 600, color: 'rgb(49, 120, 220)' }}>
            {formatCurrency(calculatePrice())}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default BulkItemModal;

