import React from 'react';
import { Tabs } from 'antd';
import { LABELS } from '../../pages/POS/pos.constants';

const OrderTabs = ({ orders, activeOrderId, onActiveOrderChange, onAddOrder, onRemoveOrder }) => {
  return (
    <Tabs
      type="editable-card"
      activeKey={activeOrderId}
      onChange={onActiveOrderChange}
      onEdit={(targetKey, action) => {
        if (action === 'add') onAddOrder();
        if (action === 'remove') onRemoveOrder(targetKey);
      }}
      items={orders.map((o) => ({
        key: o.id,
        label: `${LABELS.INVOICE} ${o.displayNumber}`,
        closable: orders.length > 1,
      }))}
      style={{ marginBottom: 12 }}
    />
  );
};

export default OrderTabs;

