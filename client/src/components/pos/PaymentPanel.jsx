import React from 'react';
import { Card, InputNumber, Divider, Space, Button } from 'antd';
import { formatCurrency, formatMoney, parseMoney } from '../../utils/format';
import { LABELS, PAYMENT_METHODS } from '../../pages/POS/pos.constants';
import CustomerSelect from './CustomerSelect';

const PaymentPanel = ({
  customers,
  selectedCustomer,
  onCustomerChange,
  onAddCustomer,
  totals,
  tempPaidAmount,
  onPaidAmountChange,
  paymentMethod,
  onPaymentMethodChange,
  cart,
  loading,
  onConfirmCheckout,
  onHoldOrder,
  onCancelOrder,
}) => {
  const isCartEmpty = cart.length === 0;
  const changeAmount = tempPaidAmount - totals.total;
  const hasChange = tempPaidAmount > 0;

  return (
    <div style={{ position: 'sticky', top: 16, alignSelf: 'flex-start', zIndex: 30 }}>
      <Card>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, fontSize: 17 }}>
            {/* <label style={{ fontWeight: 600 }}>Khách hàng:</label> */}
          </div> 
          <CustomerSelect
            customers={customers}
            selectedCustomer={selectedCustomer}
            onChange={onCustomerChange}
            onAddCustomer={onAddCustomer}
          />
        </div>
        <div style={{ fontSize: 15, background: 'rgb(255 255 255)', paddingTop: 10, borderRadius: 8 }}>
          {/* <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center', fontWeight: 500 }}>
            <span>Tạm tính:</span>
            <strong style={{ whiteSpace: 'nowrap',fontSize: 20 }}>{formatCurrency(totals.subtotal)}</strong>
          </div> */}
          {/* <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center',fontWeight: 500 }}>
            <span>VAT:</span>
            <strong style={{ whiteSpace: 'nowrap',fontSize: 20 }}>{formatCurrency(totals.vatAmount)}</strong>
          </div> */}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center', fontWeight: 500 }}>
            <span>{LABELS.TOTAL_AMOUNT}</span>
            <strong style={{ color: 'rgb(49, 120, 220)', whiteSpace: 'nowrap', fontSize: 20 }}>{formatCurrency(totals.total)}</strong>
          </div>
        </div>

        <div className="money-input-wrapper" style={{ marginBottom: 15, display: 'flex', alignItems: 'center', gap: 12 }}>
          <label style={{ fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap' }}>
            {LABELS.PAID_AMOUNT}
          </label>
          <InputNumber
            className="money-input"
            style={{ 
              flex: 1,
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              borderRadius: 0,
              borderBottom: '2px solid #d9d9d9',
              boxShadow: 'none'
            }}
            placeholder="0"
            min={0}
            value={tempPaidAmount}
            onChange={onPaidAmountChange}
            formatter={value => formatMoney(value)}
            parser={value => parseMoney(value)}
            size="large"
            disabled={isCartEmpty}
            controls={false}
          />
        </div>

        {hasChange && (
          <div style={{ 
            marginBottom: 16
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>
                {changeAmount >= 0 ? LABELS.CHANGE : LABELS.SHORTAGE}
              </div>
              <div style={{ 
                fontSize: 20, 
                fontWeight: 500, 
                color: changeAmount >= 0 ? '#52c41a' : '#fa8c16' 
              }}>
                {formatCurrency(Math.abs(changeAmount))}
              </div>
            </div>
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 12, fontWeight: 600, fontSize: 15 }}>
            {LABELS.PAYMENT_METHOD}
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <div 
              onClick={() => !isCartEmpty ? onPaymentMethodChange(PAYMENT_METHODS.CASH) : null}
              style={{ 
                flex: 1,
                padding: '12px 8px',
                border: `2px solid ${paymentMethod === PAYMENT_METHODS.CASH ? '#1890ff' : '#d9d9d9'}`,
                borderRadius: 8,
                cursor: isCartEmpty ? 'not-allowed' : 'pointer',
                background: paymentMethod === PAYMENT_METHODS.CASH ? '#f0f7ff' : '#fff',
                opacity: isCartEmpty ? 0.5 : 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6
              }}
            >
              <div style={{ 
                width: 20, 
                height: 20, 
                borderRadius: '50%', 
                border: `2px solid ${paymentMethod === PAYMENT_METHODS.CASH ? '#1890ff' : '#d9d9d9'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {paymentMethod === PAYMENT_METHODS.CASH && (
                  <div style={{ 
                    width: 12, 
                    height: 12, 
                    borderRadius: '50%', 
                    background: '#1890ff' 
                  }} />
                )}
              </div>
              <span style={{ fontWeight: paymentMethod === PAYMENT_METHODS.CASH ? 600 : 400, fontSize: 14 }}>{LABELS.CASH}</span>
            </div>
            <div 
              onClick={() => !isCartEmpty ? onPaymentMethodChange(PAYMENT_METHODS.TRANSFER) : null}
              style={{ 
                flex: 1,
                padding: '12px 8px',
                border: `2px solid ${paymentMethod === PAYMENT_METHODS.TRANSFER ? '#1890ff' : '#d9d9d9'}`,
                borderRadius: 8,
                cursor: isCartEmpty ? 'not-allowed' : 'pointer',
                background: paymentMethod === PAYMENT_METHODS.TRANSFER ? '#f0f7ff' : '#fff',
                opacity: isCartEmpty ? 0.5 : 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6
              }}
            >
              <div style={{ 
                width: 20, 
                height: 20, 
                borderRadius: '50%', 
                border: `2px solid ${paymentMethod === PAYMENT_METHODS.TRANSFER ? '#1890ff' : '#d9d9d9'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {paymentMethod === PAYMENT_METHODS.TRANSFER && (
                  <div style={{ 
                    width: 12, 
                    height: 12, 
                    borderRadius: '50%', 
                    background: '#1890ff' 
                  }} />
                )}
              </div>
              <span style={{ fontWeight: paymentMethod === PAYMENT_METHODS.TRANSFER ? 600 : 400, fontSize: 14 }}>{LABELS.TRANSFER}</span>
            </div>
          </div>
        </div>

        <Divider />

        <Space direction="vertical" style={{ width: '100%' }}>
          <Button
            type="primary"
            size="large"
            block
            onClick={onConfirmCheckout}
            loading={loading}
            disabled={isCartEmpty}
            style={{ height: 50, fontSize: 16, fontWeight: 600 }}
          >
            {LABELS.CONFIRM_PAYMENT} {cart.length > 0 && `(${cart.length} món)`}
          </Button>
          
          <Button
            size="large"
            block
            disabled={isCartEmpty}
            onClick={onHoldOrder}
            loading={loading}
            style={{ height: 45, fontSize: 15 }}
          >
            {LABELS.HOLD_ORDER}
          </Button>

          <Button
            size="large"
            block
            danger
            onClick={onCancelOrder}
            disabled={isCartEmpty}
            style={{ height: 45, fontSize: 15 }}
          >
            {LABELS.CANCEL_ORDER}
          </Button>
        </Space>
      </Card>
    </div>
  );
};

export default PaymentPanel;

