import React, { useState } from 'react';
import { Upload, Button, Image, Space, Spin, message } from 'antd';
import { DeleteOutlined, UploadOutlined, PlusOutlined } from '@ant-design/icons';
import axios from 'axios';
import { getImageUrl } from '../utils/api-config';

const ImageUpload = ({ value, onChange, disabled = false }) => {
  const [loading, setLoading] = useState(false);

  const handleUpload = async (file) => {
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      message.error('Kích thước ảnh không được vượt quá 5MB');
      return false;
    }

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      message.error('Chỉ chấp nhận file ảnh (jpg, png, gif, webp)');
      return false;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const token = localStorage.getItem('token');
      
      // Sử dụng relative URL để hoạt động với cả ngrok và local
      const uploadUrl = '/api/uploads/upload';
      
      console.log('Uploading image...', { fileName: file.name, fileSize: file.size });
      
      const response = await axios.post(uploadUrl, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('Upload success:', response.data);

      // Update form with image path
      onChange(response.data.imagePath);
      message.success('Tải ảnh lên thành công');
    } catch (error) {
      console.error('Upload error:', error);
      console.error('Error response:', error.response?.data);
      console.error('Error status:', error.response?.status);
      
      const errorMsg = error.response?.data?.message || error.message || 'Lỗi tải ảnh lên';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }

    return false; // Prevent automatic upload by Ant Design
  };

  const handleDelete = async () => {
    if (!value) return;

    try {
      setLoading(true);
      const filename = value.split('/').pop();
      const token = localStorage.getItem('token');
      
      // Sử dụng relative URL
      const deleteUrl = `/api/uploads/delete/${filename}`;
      
      await axios.delete(deleteUrl, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      onChange(null);
      message.success('Đã xóa ảnh');
    } catch (error) {
      console.error('Delete error:', error);
      message.error('Lỗi xóa ảnh');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Spin spinning={loading}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          {value ? (
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <Image
                src={getImageUrl(value)}
                width={150}
                height={150}
                style={{ objectFit: 'cover', borderRadius: 8 }}
              />
              <Button
                type="primary"
                danger
                icon={<DeleteOutlined />}
                size="small"
                onClick={handleDelete}
                disabled={disabled}
                style={{ position: 'absolute', bottom: 8, right: 8 }}
              >
                Xóa
              </Button>
            </div>
          ) : (
            <div
              style={{
                width: 150,
                height: 150,
                border: '2px dashed #d9d9d9',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#fafafa'
              }}
            >
              <PlusOutlined style={{ fontSize: 24, color: '#bfbfbf' }} />
            </div>
          )}
        </div>

        <Upload
          accept="image/*"
          capture="environment"
          beforeUpload={handleUpload}
          maxCount={1}
          disabled={disabled || loading}
          showUploadList={false}
        >
          <Button 
            disabled={disabled || loading}
            size="large"
            type={value ? 'default' : 'primary'}
          >
            {value ? 'Đổi ảnh' : 'Chụp ảnh'}
          </Button>
        </Upload>
        
        <Upload
          accept="image/*"
          beforeUpload={handleUpload}
          maxCount={1}
          disabled={disabled || loading}
          showUploadList={false}
        >
          <Button 
            disabled={disabled || loading}
            size="large"
          >
          Chọn từ thư viện
          </Button>
        </Upload>
      </div>
    </Spin>
  );
};

export default ImageUpload;
