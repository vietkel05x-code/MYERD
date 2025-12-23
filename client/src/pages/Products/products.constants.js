// Search types
export const SEARCH_TYPES = {
  ALL: 'all',
  NAME: 'name',
  SKU: 'sku',
  BARCODE: 'barcode',
};

// Filter values
export const FILTER_ALL = 'all';
export const FILTER_NONE = 'none';

// Status values
export const STATUS_ACTIVE = 'Hoạt động';
export const STATUS_INACTIVE = 'Ngừng';

// Unit options
export const UNIT_OPTIONS = [
  { label: 'Cái', value: 'cái' },
  { label: 'Bộ', value: 'bộ' },
  { label: 'Cây', value: 'cây' },
  { label: 'Mét', value: 'mét' },
  { label: 'Kg', value: 'kg' },
  { label: 'Viên', value: 'viên' },
  { label: 'Lọ', value: 'lọ' },
  { label: 'Hộp', value: 'hộp' },
];

// Price types
export const PRICE_TYPES = {
  COST: 'cost',
  SELL: 'sell',
};

// Adjust types
export const ADJUST_TYPES = {
  PERCENT: 'percent',
  AMOUNT: 'amount',
};

// Default form values
export const DEFAULT_FORM_VALUES = {
  vatPercent: 0,
  warrantyMonths: 0,
  isActive: true,
  sku: '',
};

// Labels
export const LABELS = {
  PAGE_TITLE: 'Quản lý sản phẩm',
  SEARCH_PLACEHOLDER: 'Nhập tên, mã SKU hoặc barcode...',
  SEARCH_LABEL: 'Tìm kiếm',
  CATEGORY_LABEL: 'Danh mục',
  SUPPLIER_LABEL: 'Nhà cung cấp',
  ALL_CATEGORIES: 'Tất cả danh mục',
  ALL_SUPPLIERS: 'Tất cả NCC',
  UNCATEGORIZED: 'Chưa phân loại',
  NO_SUPPLIER: 'Chưa có NCC',
  TOTAL_PRODUCTS: 'Tổng số sản phẩm',
  FOUND: 'tìm được',
  ADD_PRODUCT: 'Thêm sản phẩm',
  IMPORT_EXCEL: 'Import Excel',
  EXPORT_EXCEL: 'Xuất Excel',
  BULK_PRICE_ADJUST: 'Điều chỉnh giá',
  EDIT_PRODUCT: 'Cập nhật sản phẩm',
  ADD_PRODUCT_TITLE: 'Thêm sản phẩm',
  IMAGE: 'Hình ảnh sản phẩm',
  BASIC_INFO: 'Thông tin cơ bản',
  UNIT_MEASURE: 'Đơn vị & Đo lường',
  PRICE_TAX: 'Giá & Thuế',
  STOCK_WARRANTY: 'Tồn kho & Bảo hành',
  SKU: 'Mã SKU',
  BARCODE: 'Mã vạch',
  PRODUCT_NAME: 'Tên sản phẩm',
  CATEGORY: 'Danh mục',
  DESCRIPTION: 'Mô tả',
  UNIT: 'Đơn vị',
  UNIT_LENGTH: 'Độ dài đơn vị',
  PRICE_COST: 'Giá vốn',
  PRICE_SELL: 'Giá bán',
  VAT_PERCENT: 'VAT (%)',
  STOCK_MIN: 'Tồn tối thiểu',
  WARRANTY_MONTHS: 'Bảo hành (tháng)',
  STATUS: 'Trạng thái',
  ACTIVE: 'Hoạt động',
  INACTIVE: 'Ngừng',
  AUTO_GENERATE_SKU: 'Mã SKU sẽ được tự động tạo khi bạn nhập tên sản phẩm',
  AUTO_SKU_BUTTON: 'Tự động',
  SCAN_BARCODE: 'Quét',
  BARCODE_EXISTS: 'Mã vạch đã tồn tại',
  PRICE_HISTORY: 'Lịch sử giá',
  MANAGE_VARIANTS: 'Quản lý biến thể',
  VARIANTS: 'Biến thể',
  VARIANT_NAME: 'Tên biến thể',
  VARIANT_SKU: 'Mã SKU',
  VARIANT_BARCODE: 'Mã vạch',
  VARIANT_STOCK: 'Tồn kho',
  VARIANT_STOCK_MIN: 'Tồn tối thiểu',
  VARIANT_STATUS: 'Trạng thái',
  ADD_VARIANT: 'Thêm biến thể',
  EDIT_VARIANT: 'Sửa biến thể',
  VARIANT_LIST: 'Danh sách biến thể',
  UPDATE_VARIANT: 'Cập nhật',
  CANCEL: 'Hủy',
  DELETE: 'Xóa',
  EDIT: 'Sửa',
  CONFIRM_DELETE: 'Xác nhận xóa',
  CONFIRM_DELETE_PRODUCT: 'Bạn có chắc chắn muốn xóa sản phẩm này?',
  CONFIRM_DELETE_VARIANT: 'Bạn có chắc chắn muốn xóa biến thể này?',
  IMPORT_TITLE: 'Import sản phẩm từ Excel',
  IMPORT_INSTRUCTIONS: 'Hướng dẫn',
  DOWNLOAD_TEMPLATE: 'Tải file mẫu',
  SELECT_EXCEL_FILE: 'Chọn file Excel để import',
  BULK_PRICE_TITLE: 'Điều chỉnh giá hàng loạt',
  PRICE_TYPE: 'Loại giá',
  ADJUST_TYPE: 'Kiểu điều chỉnh',
  ADJUST_VALUE: 'Giá trị điều chỉnh',
  ADJUST_HELP: 'Nhập số dương để tăng, số âm để giảm',
  BY_PERCENT: 'Theo phần trăm (%)',
  BY_AMOUNT: 'Theo số tiền (đ)',
  EMPTY_PRODUCTS: 'Danh sách sản phẩm trống',
  NO_PRODUCTS_FOUND: 'Không tìm thấy sản phẩm',
};

// Excel import/export column names
export const EXCEL_COLUMNS = {
  SKU_REQUIRED: 'Mã SKU (*)',
  SKU: 'Mã SKU',
  BARCODE: 'Mã vạch',
  PRODUCT_NAME_REQUIRED: 'Tên sản phẩm (*)',
  PRODUCT_NAME: 'Tên sản phẩm',
  VARIANT_NAME: 'Tên biến thể',
  DESCRIPTION: 'Mô tả',
  CATEGORY: 'Danh mục',
  UNIT_REQUIRED: 'Đơn vị (*)',
  UNIT: 'Đơn vị',
  PRICE_COST_REQUIRED: 'Giá vốn (*)',
  PRICE_COST: 'Giá vốn',
  PRICE_SELL_REQUIRED: 'Giá bán (*)',
  PRICE_SELL: 'Giá bán',
  VAT_PERCENT: 'VAT %',
  STOCK: 'Tồn kho',
  STOCK_MIN: 'Tồn kho tối thiểu',
  WARRANTY: 'Bảo hành (tháng)',
  IMAGE: 'Hình ảnh',
  STATUS: 'Trạng thái',
};

