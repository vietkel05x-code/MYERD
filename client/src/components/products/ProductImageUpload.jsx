import React from 'react';
import { Form } from 'antd';
import ImageUpload from '../ImageUpload';

const ProductImageUpload = ({ form }) => {
  return (
    <Form.Item name="imageUrl" label="Hình ảnh sản phẩm">
      <ImageUpload />
    </Form.Item>
  );
};

export default ProductImageUpload;

