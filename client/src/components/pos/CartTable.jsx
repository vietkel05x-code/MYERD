import React, { useMemo } from 'react';
import { Table, Button, InputNumber, Space, Image } from 'antd';
import { formatCurrency } from '../../utils/format';
import { getImageUrl } from '../../utils/api-config';
import { getCartItemKey } from '../../pages/POS/pos.utils';
import { LABELS } from '../../pages/POS/pos.constants';


const CartTable = ({ cart, updateQuantity, removeFromCart }) => {
  const cartColumns = useMemo(() => [
    {
      title: LABELS.PRODUCT,
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {record.imageUrl ? (
            <Image
              src={getImageUrl(record.imageUrl)}
              alt={text}
              width={40}
              height={40}
              style={{ objectFit: 'cover', borderRadius: 4 }}
              preview={true}
              placeholder={<div style={{ width: 40, height: 40, backgroundColor: '#f0f0f0', borderRadius: 4 }} />}
            />
          ) : (
            <div style={{ width: 40, height: 40, backgroundColor: '#f0f0f0', borderRadius: 4 }} />
          )}
          <div>
            <div style={{ fontWeight: 700, fontSize: 17 }}>{text}</div>
            <div style={{ fontSize: 13, color: '#999' }}>{record.sku}</div>
            <div style={{ fontSize: 17, color: '#1890ff', marginTop: 2 }}>{formatCurrency(record.price)}</div>
          </div>
        </div>
      )
    },
    {
      title: LABELS.QUANTITY_COLUMN,
      align: 'center',
      fontWeight: 700,
      dataIndex: 'quantity',
      key: 'quantity',
      width: 140,
      render: (val, record) => {
        if (record.isBulk) {
          return <span>{record.bulkQuantity}{record.bulkUnit}</span>;
        }
        const itemKey = getCartItemKey(record);
        const isOverStock = val > (record.stockQuantity || 0);
        return (
          <div>
            <Space.Compact style={{ width: '100%' }}>
              <Button 
                size="medium"
                onClick={() => updateQuantity(itemKey, val - 1, record.isBulk)}
                disabled={val <= 1}
              >
                -
              </Button>
              <InputNumber
                min={1}
                value={val}
                size="medium"
                onChange={(v) => updateQuantity(itemKey, v, record.isBulk)}
                style={{ 
                  width: '60px', 
                  textAlign: 'center',
                  color: isOverStock ? '#ff4d4f' : undefined,
                  fontWeight: isOverStock ? 'bold' : undefined
                }}
                controls={false}
              />
              <Button 
                size="medium"
                onClick={() => updateQuantity(itemKey, val + 1, record.isBulk)}
              >
                +
              </Button>
            </Space.Compact>
            {isOverStock && (
              <div style={{ fontSize: 11, color: '#ff4d4f', marginTop: 4, fontWeight: 600 }}>
                {LABELS.OVER_STOCK} ({record.stockQuantity})
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: LABELS.TOTAL_COLUMN,
      key: 'total',
      width: 120,
      align: 'right',
      render: (_, record) => {
        const itemTotal = record.isBulk ? record.bulkTotalPrice : record.price * record.quantity;
        const itemDiscount = itemTotal * (record.discountPercent / 100);
        return (
          <div>
            <div style={{ fontWeight: 600, color: '#1890ff' }}>{formatCurrency(itemTotal - itemDiscount)}</div>
            {record.discountPercent > 0 && (
              <div style={{ fontSize: 11, color: '#999', textDecoration: 'line-through' }}>
                {formatCurrency(itemTotal)}
              </div>
            )}
          </div>
        );
      }
    },
    {
      title: '',
      key: 'action',
      width: 50,
      render: (_, record) => {
        const itemKey = getCartItemKey(record);
        return (
          <Button 
            type="text" 
            danger 
            onClick={() => removeFromCart(itemKey)}
            size="small"
          >
            {LABELS.REMOVE}
          </Button>
        );
      }
    }
  ], [cart]);

  return (
    <Table
      style={{ marginTop: 16 }}
      columns={cartColumns}
      dataSource={cart}
      rowKey={(record) => getCartItemKey(record)}
      pagination={false}
      locale={{ emptyText: LABELS.EMPTY_CART }}
      size="small"
    />
  );
};

export default CartTable;

