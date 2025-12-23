import React from 'react';
import { Modal, Empty } from 'antd';
import { formatCurrency } from '../../utils/format';
import { LABELS } from '../../pages/POS/pos.constants';

const VariantModal = ({
  visible,
  product,
  variants,
  onSelectVariant,
  onCancel,
}) => {
  return (
    <Modal
      title={`${LABELS.SELECT_VARIANT} - ${product?.name}`}
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={700}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
        {variants.map((variant) => {
          const isOutOfStock = variant.stock_quantity <= 0;
          return (
            <div
              key={variant.id}
              onClick={() => !isOutOfStock && onSelectVariant(variant)}
              style={{
                border: '2px solid #d9d9d9',
                borderRadius: 8,
                padding: 16,
                cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s',
                opacity: isOutOfStock ? 0.5 : 1,
                background: isOutOfStock ? '#f5f5f5' : '#fff',
              }}
              onMouseEnter={(e) => {
                if (!isOutOfStock) {
                  e.currentTarget.style.borderColor = '#1890ff';
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#d9d9d9';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: isOutOfStock ? '#999' : '#000' }}>
                {variant.variant_name}
              </div>
              <div style={{ fontSize: 12, color: '#999', marginBottom: 4 }}>
                SKU: {variant.sku}
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, color: isOutOfStock ? '#999' : '#52c41a', marginBottom: 8 }}>
                {formatCurrency(variant.price_sell)}
              </div>
              <div style={{ 
                fontSize: 12, 
                padding: '4px 8px', 
                borderRadius: 4, 
                background: isOutOfStock ? '#ff4d4f' : variant.stock_quantity < 10 ? '#fa8c16' : '#52c41a',
                color: '#fff',
                textAlign: 'center'
              }}>
                {isOutOfStock ? LABELS.OUT_OF_STOCK : `${LABELS.STOCK} ${variant.stock_quantity}`}
              </div>
            </div>
          );
        })}
      </div>
      {variants.length === 0 && (
        <Empty description={LABELS.NO_VARIANTS} />
      )}
    </Modal>
  );
};

export default VariantModal;

