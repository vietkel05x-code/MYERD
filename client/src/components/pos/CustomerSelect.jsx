import React from 'react';
import { Select, Button } from 'antd';
import { LABELS } from '../../pages/POS/pos.constants';

const CustomerSelect = ({ customers, selectedCustomer, onChange, onAddCustomer }) => {
  return (
    <Select
      className="custom-select"
      style={{ width: '100%' }}
      placeholder={LABELS.CUSTOMER_PLACEHOLDER}
      allowClear
      showSearch
      optionFilterProp="children"
      value={selectedCustomer}
      onChange={onChange}
      dropdownRender={(originMenu) => (
        <>
          <div
            style={{
              padding: 8,
              borderBottom: '1px solid #f0f0f0',
              textAlign: 'center',
            }}
          >
            <Button type="link" onClick={onAddCustomer}>
              {LABELS.ADD_CUSTOMER}
            </Button>
          </div>
          {originMenu}
        </>
      )}
    >
      {customers.map(c => (
        <Select.Option key={c.id} value={c.id}>
          {c.name} - {c.phone}
        </Select.Option>
      ))}
    </Select>
  );
};

export default CustomerSelect;

