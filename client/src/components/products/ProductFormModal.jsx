import React from 'react';
import { Modal, Form, Input, InputNumber, Select, Row, Col, Divider, Switch, Alert, Button, message } from 'antd';
import { formatMoney, parseMoney } from '../../utils/format';
import { LABELS, UNIT_OPTIONS } from '../../pages/Products/products.constants';
import ProductImageUpload from './ProductImageUpload';
import BarcodeScanner from '../BarcodeScanner';

const ProductFormModal = ({
  visible,
  editingProduct,
  form,
  categories,
  barcodeWarning,
  onCancel,
  onSubmit,
  onBarcodeChange,
  onBarcodeScanned,
  barcodeScannerVisible,
  onBarcodeScannerClose,
  onBarcodeScannerOpen,
  onBarcodeWarningClose,
  generateSKU,
}) => {
  const handleOk = () => {
    form.submit();
  };

  return (
    <>
      <Modal
        title={editingProduct ? LABELS.EDIT_PRODUCT : LABELS.ADD_PRODUCT_TITLE}
        open={visible}
        onCancel={onCancel}
        onOk={handleOk}
        width={1100}
        styles={{ body: { maxHeight: '75vh', overflowY: 'auto', overflowX: 'hidden' } }}
        centered
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <ProductImageUpload form={form} />

          <Divider orientation="left" style={{ margin: '16px 0' }}>{LABELS.BASIC_INFO}</Divider>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item 
                name="sku" 
                label={LABELS.SKU} 
                rules={[{ required: true, message: 'Vui lòng nhập mã SKU' }]}
                tooltip={!editingProduct ? LABELS.AUTO_GENERATE_SKU : undefined}
              >
                <Input 
                  placeholder={editingProduct ? "Nhập mã SKU" : "Sẽ tự động tạo khi nhập tên sản phẩm"} 
                  size="large"
                  suffix={
                    !editingProduct && (
                      <Button 
                        type="link" 
                        size="small" 
                        onClick={() => {
                          const name = form.getFieldValue('name') || '';
                          if (!name || name.trim() === '') {
                            message.warning('Vui lòng nhập tên sản phẩm trước');
                            return;
                          }
                          const generatedSKU = generateSKU(name);
                          form.setFieldsValue({ sku: generatedSKU });
                        }}
                        style={{ padding: 0, height: 'auto' }}
                      >
                        {LABELS.AUTO_SKU_BUTTON}
                      </Button>
                    )
                  }
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="barcode" label={LABELS.BARCODE}>
                <Input.Search
                  placeholder="Nhập mã vạch hoặc quét"
                  onChange={onBarcodeChange}
                  size="large"
                  // enterButton={
                  //   <Button onClick={onBarcodeScannerOpen}>
                  //     {LABELS.SCAN_BARCODE}
                  //   </Button>
                  // }
                  // onSearch={onBarcodeScannerOpen}
                />
              </Form.Item>
            </Col>
          </Row>
          
          {barcodeWarning && (
            <Alert
              type="warning"
              showIcon
              message={LABELS.BARCODE_EXISTS}
              description={`Sản phẩm: ${barcodeWarning.name} (SKU: ${barcodeWarning.sku})`}
              style={{ marginBottom: 16, marginTop: -8 }}
              closable
              onClose={onBarcodeWarningClose}
            />
          )}

          <Row gutter={16}>
            <Col span={16}>
              <Form.Item name="name" label={LABELS.PRODUCT_NAME} rules={[{ required: true }]}>
                <Input 
                  placeholder="Nhập tên sản phẩm" 
                  size="large"
                  onChange={(e) => {
                    if (!editingProduct) {
                      const currentSKU = form.getFieldValue('sku');
                      if (!currentSKU || currentSKU.trim() === '') {
                        const generatedSKU = generateSKU(e.target.value);
                        form.setFieldsValue({ sku: generatedSKU });
                      }
                    }
                  }}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="categoryId" label={LABELS.CATEGORY}>
                <Select placeholder="Chọn danh mục" allowClear size="large">
                  {categories.map(cat => (
                    <Select.Option key={cat.id} value={cat.id}>
                      {cat.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="description" label={LABELS.DESCRIPTION}>
            <Input.TextArea rows={2} placeholder="Nhập mô tả sản phẩm" />
          </Form.Item>

          <Divider orientation="left" style={{ margin: '16px 0' }}>{LABELS.UNIT_MEASURE}</Divider>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="unit" label={LABELS.UNIT} rules={[{ required: true }]}>
                <Select size="large">
                  {UNIT_OPTIONS.map(opt => (
                    <Select.Option key={opt.value} value={opt.value}>
                      {opt.label}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item 
                name="unitLength" 
                label={LABELS.UNIT_LENGTH}
                tooltip="Nhập độ dài của 1 đơn vị (VD: 4 cho ống 4m). Để trống nếu không bán lẻ."
              >
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  step={0.5}
                  size="large"
                  placeholder="VD: 4, 6, 10"
                  addonAfter="mét"
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ margin: '16px 0' }}>{LABELS.PRICE_TAX}</Divider>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="priceCost" label={LABELS.PRICE_COST} rules={[{ required: true }]}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  step={1000}
                  size="large"
                  formatter={value => formatMoney(value)}
                  parser={value => parseMoney(value)}
                  placeholder="0"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="priceSell" label={LABELS.PRICE_SELL} rules={[{ required: true }]}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  step={1000}
                  size="large"
                  formatter={value => formatMoney(value)}
                  parser={value => parseMoney(value)}
                  placeholder="0"
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="vatPercent" label={LABELS.VAT_PERCENT}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  max={100} 
                  size="large"
                  placeholder="0" 
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left" style={{ margin: '16px 0' }}>{LABELS.STOCK_WARRANTY}</Divider>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="stockMin" label={LABELS.STOCK_MIN}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  size="large"
                  placeholder="0" 
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="warrantyMonths" label={LABELS.WARRANTY_MONTHS}>
                <InputNumber 
                  style={{ width: '100%' }} 
                  min={0} 
                  size="large"
                  placeholder="0" 
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="isActive" label={LABELS.STATUS} valuePropName="checked">
                <Switch 
                  checkedChildren={LABELS.ACTIVE} 
                  unCheckedChildren={LABELS.INACTIVE}
                  style={{ marginTop: 4 }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <BarcodeScanner
        visible={barcodeScannerVisible}
        onClose={onBarcodeScannerClose}
        onDetected={onBarcodeScanned}
      />
    </>
  );
};

export default ProductFormModal;

