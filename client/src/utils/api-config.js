// Get API base URL - works on both localhost, network, and ngrok
export const getApiBaseUrl = () => {
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  
  // Nếu đang dùng ngrok (HTTPS), proxy qua /api
  if (protocol === 'https:' && hostname.includes('ngrok')) {
    return ''; // Dùng relative URL để proxy hoạt động
  }
  
  // Nếu đang ở localhost
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  
  // Nếu đang ở mạng LAN (IP)
  return `http://${hostname}:5000`;
};

export const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  
  // Nếu đang dùng ngrok, ảnh phải load qua proxy API
  if (window.location.protocol === 'https:' && window.location.hostname.includes('ngrok')) {
    return imagePath; // Path relative sẽ đi qua ngrok
  }
  
  return `${getApiBaseUrl()}${imagePath}`;
};
