import React from 'react';
import { Tag } from 'antd';

const ProductStatusBadge = ({ isActive }) => {
  return isActive ? (
    <Tag color="success">Hoạt động</Tag>
  ) : (
    <Tag>Ngừng</Tag>
  );
};

export default ProductStatusBadge;

