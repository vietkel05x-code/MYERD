import React from 'react';
import { Space, Button, Tooltip } from 'antd';

const ProductActions = ({
  record,
  onManageVariants,
  onViewPriceHistory,
  onEdit,
  onDelete,
}) => {
  return (
    <Space size="small" wrap>
      <Tooltip title="Quản lý biến thể">
        <Button 
          size="small" 
          onClick={() => onManageVariants(record)}
          type={record.has_variants ? 'primary' : 'default'}
          ghost={record.has_variants}
        >
          Biến thể
        </Button>
      </Tooltip>
      <Button size="small" onClick={() => onViewPriceHistory(record)}>
        Lịch sử giá
      </Button>
      <Button type="primary" ghost size="small" onClick={() => onEdit(record)}>
        Sửa
      </Button>
      <Button danger size="small" onClick={() => onDelete(record.id)}>
        Xóa
      </Button>
    </Space>
  );
};

export default ProductActions;

