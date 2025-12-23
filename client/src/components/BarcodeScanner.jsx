import React, { useEffect, useRef, useState } from "react";
import { Modal, Button, Alert, Space } from "antd";
import {
  CameraOutlined,
  CloseOutlined,
  SwapOutlined,
  BulbOutlined,
  BulbFilled,
} from "@ant-design/icons";
import { BrowserMultiFormatReader } from "@zxing/library";

const BarcodeScanner = ({ visible, onClose, onDetected }) => {
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState(() => {
    // Lấy deviceId đã lưu từ localStorage
    return localStorage.getItem('preferredCameraId') || null;
  });

  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState(null);

  const streamRef = useRef(null);
  const [supportsTorch, setSupportsTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  const lastCodesRef = useRef([]);

  // ======================================
  // 📌 LẤY DANH SÁCH CAMERA
  // ======================================
  const listCameras = async () => {
    const reader = new BrowserMultiFormatReader();
    const cams = await reader.listVideoInputDevices();
    setDevices(cams);

    // Nếu đã có camera đã lưu và còn tồn tại trong danh sách → giữ nguyên
    const savedId = localStorage.getItem('preferredCameraId');
    if (savedId && cams.some(c => c.deviceId === savedId)) {
      setSelectedDeviceId(savedId);
      return;
    }

    // Nếu không → ưu tiên camera sau
    const backCam = cams.find((d) =>
      d.label.toLowerCase().includes("back") ||
      d.label.toLowerCase().includes("rear")
    );

    const defaultId = backCam ? backCam.deviceId : cams[0]?.deviceId;
    setSelectedDeviceId(defaultId);
    if (defaultId) {
      localStorage.setItem('preferredCameraId', defaultId);
    }
  };

  // ======================================
  // 📌 BẮT ĐẦU QUÉT
  // ======================================
  const startScanning = async () => {
    try {
      setError(null);
      setIsScanning(true);
      lastCodesRef.current = [];

      const reader = new BrowserMultiFormatReader();
      codeReaderRef.current = reader;

      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

      // Constraints ĐƠN GIẢN cho iOS Safari
      let constraints;
      
      if (isIOS) {
        // iOS: Chỉ dùng facingMode đơn giản
        constraints = {
          video: {
            facingMode: "environment"
          }
        };
      } else if (selectedDeviceId) {
        // Android/PC có deviceId
        constraints = {
          video: {
            deviceId: { exact: selectedDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };
      } else {
        // Fallback
        constraints = {
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };
      }

      console.log("📷 Platform:", isIOS ? "iOS" : "Other", "| Constraints:", JSON.stringify(constraints));

      reader.decodeFromConstraints(
        constraints,
        "barcode-video",
        (result, err) => {
          if (result) {
            const code = result.getText();
            const format = result.getBarcodeFormat();
            
            console.log("🔍 Detected:", code, format);

            lastCodesRef.current.push(code);
            if (lastCodesRef.current.length > 2) {
              lastCodesRef.current.shift();
            }

            // 2 lần giống nhau = xác thực OK
            if (
              lastCodesRef.current.length === 2 &&
              lastCodesRef.current[0] === lastCodesRef.current[1]
            ) {
              console.log("✅ Confirmed:", code);
              stopScanning();
              onDetected(code);
              onClose();
            }
          }
        }
      );

      // Sau khi ZXing khởi tạo xong, lấy stream để check torch và enable autofocus
      setTimeout(() => {
        const video = document.getElementById("barcode-video");
        if (video && video.srcObject) {
          streamRef.current = video.srcObject;
          const track = video.srcObject.getVideoTracks()[0];
          if (track) {
            const caps = track.getCapabilities();
            
            // Bật torch nếu có
            if (caps && caps.torch) {
              setSupportsTorch(true);
            }
            
            // BẬT AUTOFOCUS CONTINUOUS nếu thiết bị hỗ trợ
            if (caps && caps.focusMode && caps.focusMode.includes("continuous")) {
              track.applyConstraints({
                advanced: [{ focusMode: "continuous" }]
              }).then(() => {
                console.log("✅ Auto-focus continuous enabled");
              }).catch(e => console.log("Focus error:", e));
            }
          }
        }
      }, 500);

    } catch (e) {
      console.error("Camera error:", e);
      
      let msg = "Không mở được camera";
      if (e.name === "NotAllowedError") {
        msg = "Bạn cần cấp quyền camera. Vào Settings → Safari → Camera → Allow";
      } else if (e.name === "NotFoundError") {
        msg = "Không tìm thấy camera trên thiết bị";
      } else if (e.name === "NotReadableError") {
        msg = "Camera đang được sử dụng bởi app khác";
      } else if (e.name === "OverconstrainedError") {
        msg = "Camera không hỗ trợ cấu hình yêu cầu";
      }
      
      setError(msg);
      setIsScanning(false);
    }
  };


  // ======================================
  // 📌 DỪNG QUÉT — BẢN ĐÃ FIX
  // ======================================
  const stopScanning = () => {
    setIsScanning(false);

    if (codeReaderRef.current) {
      try {
        codeReaderRef.current.reset();
      } catch (_) {}
      codeReaderRef.current = null;
    }

    // ❗ RẤT QUAN TRỌNG: XOÁ VIDEO STREAM CŨ
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    streamRef.current = null;
    setSupportsTorch(false);
    setTorchOn(false);
  };

  // State cho iOS camera facing
  const [iosFacingMode, setIosFacingMode] = useState(() => {
    return localStorage.getItem('iosFacingMode') || "environment";
  });

  // ======================================
  // 🔄 ĐỔI CAMERA
  // ======================================
  const switchCamera = async () => {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    
    stopScanning();
    
    if (isIOS) {
      // iOS: Đổi facingMode
      const newMode = iosFacingMode === "environment" ? "user" : "environment";
      setIosFacingMode(newMode);
      localStorage.setItem('iosFacingMode', newMode); // Lưu lại
      
      // Restart với facingMode mới
      setTimeout(() => {
        startScanningWithFacing(newMode);
      }, 300);
    } else {
      // Android/PC: Đổi deviceId
      if (devices.length < 2) return;
      
      const idx = devices.findIndex((d) => d.deviceId === selectedDeviceId);
      const next = devices[(idx + 1) % devices.length];
      setSelectedDeviceId(next.deviceId);
      localStorage.setItem('preferredCameraId', next.deviceId); // Lưu lại
      
      setTimeout(() => startScanning(), 300);
    }
  };

  // Hàm start scanning với facingMode cụ thể (cho iOS)
  const startScanningWithFacing = async (facingMode) => {
    try {
      setError(null);
      setIsScanning(true);
      lastCodesRef.current = [];

      const reader = new BrowserMultiFormatReader();
      codeReaderRef.current = reader;

      const constraints = {
        video: {
          facingMode: facingMode
        }
      };

      console.log("📷 iOS switching to:", facingMode);

      reader.decodeFromConstraints(
        constraints,
        "barcode-video",
        (result, err) => {
          if (result) {
            const code = result.getText();
            console.log("🔍 Detected:", code);

            lastCodesRef.current.push(code);
            if (lastCodesRef.current.length > 2) {
              lastCodesRef.current.shift();
            }

            if (
              lastCodesRef.current.length === 2 &&
              lastCodesRef.current[0] === lastCodesRef.current[1]
            ) {
              console.log("✅ Confirmed:", code);
              stopScanning();
              onDetected(code);
              onClose();
            }
          }
        }
      );

      setTimeout(() => {
        const video = document.getElementById("barcode-video");
        if (video && video.srcObject) {
          streamRef.current = video.srcObject;
        }
      }, 500);

    } catch (e) {
      console.error("Camera error:", e);
      setError("Không thể đổi camera");
      setIsScanning(false);
    }
  };

  // ======================================
  // 🔦 FLASH
  // ======================================
  const toggleTorch = async () => {
    if (!streamRef.current) return;

    try {
      const track = streamRef.current.getVideoTracks()[0];
      await track.applyConstraints({
        advanced: [{ torch: !torchOn }],
      });
      setTorchOn(!torchOn);
    } catch (e) {
      console.log("Torch error", e);
    }
  };

  // ======================================
  // Khi mở popup → list camera và start
  // ======================================
  useEffect(() => {
    if (visible) {
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
      
      if (isIOS) {
        // iOS: Bắt đầu quét ngay
        startScanning();
      } else {
        // Android/PC: List camera rồi start
        listCameras().then(() => {
          // Đợi một chút rồi start (để selectedDeviceId được set)
          setTimeout(() => {
            startScanning();
          }, 100);
        }).catch(() => {
          // Nếu list camera thất bại, vẫn thử start với constraints mặc định
          startScanning();
        });
      }
    } else {
      stopScanning();
    }
    
    return () => {
      stopScanning();
    };
  }, [visible]);

  // ======================================
  // Khi deviceId thay đổi → restart scanning (Android/PC only)
  // ======================================
  useEffect(() => {
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isIOS && visible && selectedDeviceId && isScanning) {
      // Chỉ restart nếu đang scan và deviceId thay đổi (do user switch camera)
      stopScanning();
      setTimeout(() => startScanning(), 100);
    }
  }, [selectedDeviceId]);

  return (
    <Modal
      title={
        <Space>
          <CameraOutlined style={{ fontSize: 20, color: "#1890ff" }} />
          <span>Quét mã vạch</span>
        </Space>
      }
      open={visible}
      onCancel={onClose}
      footer={[
        // Nút đổi camera - hiển thị cho cả iOS và PC có nhiều camera
        ((/iPhone|iPad|iPod/i.test(navigator.userAgent)) || devices.length > 1) && (
          <Button
            key="switch"
            onClick={switchCamera}
            icon={<SwapOutlined />}
            size="large"
          >
            Đổi Camera
          </Button>
        ),
        supportsTorch && (
          <Button
            key="torch"
            onClick={toggleTorch}
            icon={torchOn ? <BulbFilled /> : <BulbOutlined />}
            size="large"
            type={torchOn ? "primary" : "default"}
          >
            {torchOn ? "Tắt Flash" : "Bật Flash"}
          </Button>
        ),
        <Button key="close" onClick={onClose} icon={<CloseOutlined />} danger>
          Đóng
        </Button>,
      ]}
      width="100%"
      centered
      styles={{ body: { padding: 12 } }}
    >
      <div style={{ textAlign: "center" }}>
        {error ? (
          <Alert type="error" message={error} showIcon style={{ marginBottom: 10 }} />
        ) : (
          <Alert
            type="info"
            message="Đưa mã vạch vào khung"
            description="Máy tự lấy nét - giữ khoảng cách 10–20cm"
            showIcon
            style={{ marginBottom: 10 }}
          />
        )}

        <div
          style={{
            width: "100%",
            maxWidth: 500,
            height: 400,
            margin: "0 auto",
            background: "#000",
            borderRadius: 8,
            overflow: "hidden",
            position: "relative",
          }}
        >
          <video
            id="barcode-video"
            ref={videoRef}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
            playsInline
            muted
            autoPlay
          />
        </div>
      </div>
    </Modal>
  );
};

export default BarcodeScanner;
