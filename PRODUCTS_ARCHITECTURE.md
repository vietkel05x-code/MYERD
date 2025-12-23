# Kiến trúc Products Module - Giải thích chi tiết

## 📁 Cấu trúc thư mục

```
client/src/
├── pages/
│   └── Products/
│       ├── Products.jsx              # Orchestrator component
│       ├── products.hooks.jsx        # Custom hook quản lý state & logic
│       ├── products.utils.js         # Utility functions
│       └── products.constants.js     # Constants & labels
│
└── components/
    └── products/
        ├── ProductTable.jsx          # Bảng hiển thị sản phẩm
        ├── ProductSearch.jsx         # Thanh tìm kiếm & filter
        ├── ProductFormModal.jsx      # Modal thêm/sửa sản phẩm
        ├── ProductImageUpload.jsx    # Component upload ảnh
        ├── ProductStatusBadge.jsx    # Badge trạng thái
        ├── ProductActions.jsx        # Nút thao tác (Sửa/Xóa/Variants)
        ├── PriceHistoryModal.jsx     # Modal lịch sử giá
        ├── VariantsModal.jsx         # Modal quản lý biến thể
        ├── ImportModal.jsx           # Modal import Excel
        └── BulkPriceModal.jsx        # Modal điều chỉnh giá hàng loạt
```

---

## 📄 Chi tiết từng file

### 1. **products.constants.js** - Constants & Labels

**Nhiệm vụ:**
- Lưu trữ tất cả các hằng số, labels, và giá trị mặc định
- Tránh hardcode strings trong code
- Dễ dàng thay đổi ngôn ngữ sau này

**Nội dung chính:**
- `SEARCH_TYPES`: Các loại tìm kiếm (all, name, sku, barcode)
- `FILTER_ALL`, `FILTER_NONE`: Giá trị filter
- `UNIT_OPTIONS`: Danh sách đơn vị (cái, bộ, cây, mét...)
- `PRICE_TYPES`: Loại giá (cost, sell)
- `ADJUST_TYPES`: Kiểu điều chỉnh (percent, amount)
- `LABELS`: Tất cả các text hiển thị trên UI
- `EXCEL_COLUMNS`: Tên cột Excel cho import/export

**Ví dụ sử dụng:**
```javascript
import { LABELS, UNIT_OPTIONS } from './products.constants';

<Button>{LABELS.ADD_PRODUCT}</Button>
<Select options={UNIT_OPTIONS} />
```

---

### 2. **products.utils.js** - Utility Functions

**Nhiệm vụ:**
- Chứa các hàm xử lý logic thuần túy (pure functions)
- Không phụ thuộc vào React hooks hoặc state
- Có thể test độc lập

**Các hàm chính:**

#### `generateSKU(productName)`
- Tạo mã SKU tự động từ tên sản phẩm
- Loại bỏ dấu tiếng Việt
- Lấy 2-3 ký tự đầu của mỗi từ (tối đa 3 từ)
- Nếu quá ngắn, thêm timestamp

#### `filterProductsBySearch(products, searchText, searchType)`
- Lọc sản phẩm theo text tìm kiếm
- Hỗ trợ tìm theo: tên, SKU, barcode, hoặc tất cả

#### `filterProductsByCategory(products, categoryFilter)`
- Lọc theo danh mục
- Hỗ trợ: tất cả, chưa phân loại, hoặc danh mục cụ thể

#### `filterProductsBySupplier(products, supplierFilter)`
- Lọc theo nhà cung cấp
- Tương tự filter category

#### `sortProductsByCategory(products)`
- Sắp xếp: sản phẩm có danh mục trước, sau đó theo tên danh mục

#### `parseExcelRowToProduct(row, rowNum, categoryMap)`
- Parse một dòng Excel thành object sản phẩm
- Validate dữ liệu (required fields, numeric fields)
- Trả về object với `errors` array nếu có lỗi

#### `calculateBulkPrice(currentPrice, adjustType, adjustValue)`
- Tính giá mới sau khi điều chỉnh
- Hỗ trợ: theo phần trăm (%) hoặc số tiền cố định

---

### 3. **products.hooks.jsx** - Custom Hook (State & Business Logic)

**Nhiệm vụ:**
- Quản lý toàn bộ state của Products page
- Xử lý tất cả business logic
- Gọi API services
- Xử lý side effects (useEffect)

**State được quản lý:**
```javascript
// Data state
- products: Danh sách sản phẩm
- categories: Danh sách danh mục
- suppliers: Danh sách nhà cung cấp
- variants: Danh sách biến thể

// UI state
- loading: Trạng thái loading
- modalVisible: Hiển thị modal form
- editingProduct: Sản phẩm đang chỉnh sửa
- searchText, categoryFilter, supplierFilter: Filters

// Form state
- form: Ant Design Form instance
- variantForm: Form cho biến thể
- bulkPriceForm: Form điều chỉnh giá
```

**Các handlers chính:**

#### `loadProducts()`
- Gọi API: `productService.getProducts()`
- Filter & sort dữ liệu client-side
- Cập nhật state `products`

#### `handleAdd()`
- Reset form
- Mở modal thêm mới
- Set giá trị mặc định

#### `handleEdit(record)`
- Set `editingProduct`
- Populate form với dữ liệu sản phẩm
- Mở modal

#### `handleSubmit(values)`
- Validate & auto-generate SKU nếu cần
- Gọi API:
  - `productService.createProduct()` (nếu mới)
  - `productService.updateProduct()` (nếu sửa)
- Reload danh sách sau khi thành công

#### `handleDelete(id)`
- Hiển thị confirm dialog
- Gọi API: `productService.deleteProduct(id)`
- Reload danh sách

#### `handleImportExcel(file)`
- Đọc file Excel bằng XLSX library
- Parse từng dòng → validate → tạo/cập nhật sản phẩm
- Xử lý variants riêng biệt
- Cập nhật inventory nếu có
- Hiển thị kết quả với danh sách lỗi

#### `handleExportProducts()`
- Lấy tất cả sản phẩm + variants
- Format dữ liệu theo cấu trúc Excel
- Tạo file Excel và download

#### `handleBulkPriceChange(values)`
- Lặp qua danh sách sản phẩm
- Tính giá mới
- Gọi API: `productService.updateProduct()` cho từng sản phẩm

**Return:**
Hook trả về object chứa:
- Tất cả state
- Tất cả setters
- Tất cả handlers
- Utility functions (generateSKU)

---

### 4. **Products.jsx** - Orchestrator Component

**Nhiệm vụ:**
- Component chính, chỉ làm nhiệm vụ **compose** các component con
- Không chứa business logic
- Chỉ gọi hook và truyền props

**Luồng hoạt động:**
1. Gọi `useProducts()` hook → nhận state & handlers
2. Render UI với các component con
3. Truyền props từ hook xuống components

**Cấu trúc render:**
```jsx
<Products>
  ├── Header (Title + Action buttons)
  ├── ProductSearch (Search & filters)
  ├── ProductTable (Danh sách sản phẩm)
  └── Modals:
      ├── ProductFormModal
      ├── PriceHistoryModal
      ├── VariantsModal
      ├── ImportModal
      └── BulkPriceModal
```

---

### 5. **ProductTable.jsx** - Bảng sản phẩm

**Nhiệm vụ:**
- Hiển thị danh sách sản phẩm dạng table
- Render columns với format đẹp
- Xử lý các action buttons

**Props nhận:**
- `products`: Danh sách sản phẩm
- `loading`: Trạng thái loading
- `onManageVariants`: Handler mở modal variants
- `onViewPriceHistory`: Handler xem lịch sử giá
- `onEdit`: Handler sửa sản phẩm
- `onDelete`: Handler xóa sản phẩm

**Columns:**
- Ảnh, SKU, Barcode, Tên, Danh mục, Giá bán, Tồn kho, Thao tác

---

### 6. **ProductSearch.jsx** - Tìm kiếm & Filter

**Nhiệm vụ:**
- Hiển thị input tìm kiếm
- Dropdown filter danh mục
- Dropdown filter nhà cung cấp
- Hiển thị số lượng sản phẩm

**Props nhận:**
- `searchText`, `onSearchTextChange`
- `categoryFilter`, `onCategoryFilterChange`
- `supplierFilter`, `onSupplierFilterChange`
- `categories`, `suppliers`
- `productsCount`

**Luồng:**
1. User nhập text → `onSearchTextChange` → update state
2. Hook tự động debounce 100ms → gọi `loadProducts()`
3. Filter client-side trong `loadProducts()`

---

### 7. **ProductFormModal.jsx** - Form thêm/sửa

**Nhiệm vụ:**
- Modal form để thêm/sửa sản phẩm
- Chứa tất cả các field: SKU, barcode, tên, giá, tồn kho...
- Auto-generate SKU khi nhập tên
- Validate barcode trùng lặp
- Tích hợp barcode scanner

**Props nhận:**
- `visible`, `editingProduct`, `form`
- `categories`, `barcodeWarning`
- `onSubmit`: Handler submit form
- `onBarcodeChange`, `onBarcodeScanned`
- `generateSKU`: Function tạo SKU

**Luồng submit:**
1. User điền form → click "OK"
2. Form validation (Ant Design)
3. `onSubmit(values)` được gọi
4. Hook xử lý: validate SKU, gọi API, reload

---

### 8. **VariantsModal.jsx** - Quản lý biến thể

**Nhiệm vụ:**
- Modal quản lý biến thể của sản phẩm
- Form thêm/sửa variant
- Bảng danh sách variants
- Actions: Sửa, Xóa variant

**Props nhận:**
- `product`: Sản phẩm chính
- `variants`: Danh sách variants
- `variantForm`: Form instance
- `onSaveVariant`, `onEditVariant`, `onDeleteVariant`

---

### 9. **ImportModal.jsx** - Import Excel

**Nhiệm vụ:**
- Modal upload file Excel
- Hiển thị hướng dẫn
- Button tải file mẫu

**Props nhận:**
- `visible`, `onClose`
- `onImport`: Handler xử lý file
- `onDownloadTemplate`: Tải file mẫu

---

### 10. **BulkPriceModal.jsx** - Điều chỉnh giá hàng loạt

**Nhiệm vụ:**
- Modal form điều chỉnh giá cho nhiều sản phẩm
- Chọn loại giá (vốn/bán)
- Chọn kiểu điều chỉnh (% hoặc số tiền)
- Nhập giá trị điều chỉnh

---

## 🔄 Luồng di chuyển từ UI đến Backend

### **Ví dụ 1: Thêm sản phẩm mới**

```
1. USER ACTION
   └─> Click button "Thêm sản phẩm"
       │
       ▼
2. Products.jsx
   └─> onClick={handleAdd}
       │
       ▼
3. products.hooks.jsx
   └─> handleAdd()
       ├─> setEditingProduct(null)
       ├─> form.resetFields()
       └─> setModalVisible(true)
       │
       ▼
4. Products.jsx (re-render)
   └─> <ProductFormModal visible={true} />
       │
       ▼
5. USER ACTION
   └─> Điền form → Click "OK"
       │
       ▼
6. ProductFormModal.jsx
   └─> form.submit()
       └─> onFinish={onSubmit}
           │
           ▼
7. Products.jsx
   └─> onSubmit={handleSubmit}
       │
       ▼
8. products.hooks.jsx
   └─> handleSubmit(values)
       ├─> Validate & generate SKU nếu cần
       ├─> productService.createProduct(values)
       │   │
       │   ▼
       │   services/index.js
       │   └─> api.post('/products', data)
       │       │
       │       ▼
       │   services/api.js
       │   └─> axios.post(baseURL + '/products', data)
       │       │
       │       ▼
       │   HTTP Request → Backend
       │   └─> POST http://localhost:3000/api/products
       │       │
       │       ▼
       │   server/routes/products.js
       │   └─> router.post('/', productController.createProduct)
       │       │
       │       ▼
       │   server/controllers/productController.js
       │   └─> createProduct()
       │       ├─> Validate data
       │       ├─> Insert vào database
       │       └─> Return response
       │
       ├─> message.success('Đã thêm sản phẩm')
       ├─> setModalVisible(false)
       └─> loadProducts() // Reload danh sách
           │
           ▼
9. products.hooks.jsx
   └─> loadProducts()
       └─> productService.getProducts()
           └─> GET /api/products
               └─> Backend trả về danh sách mới
                   └─> setProducts(data.products)
                       │
                       ▼
10. Products.jsx (re-render)
    └─> <ProductTable products={newProducts} />
        └─> UI hiển thị sản phẩm mới
```

---

### **Ví dụ 2: Tìm kiếm sản phẩm**

```
1. USER ACTION
   └─> Nhập text vào search box
       │
       ▼
2. ProductSearch.jsx
   └─> onChange={(e) => onSearchTextChange(e.target.value)}
       │
       ▼
3. Products.jsx
   └─> onSearchTextChange={setSearchText}
       │
       ▼
4. products.hooks.jsx
   └─> setSearchText(newValue)
       │
       ▼
5. useEffect (debounce 100ms)
   └─> setTimeout(() => loadProducts(), 100)
       │
       ▼
6. products.hooks.jsx
   └─> loadProducts()
       ├─> productService.getProducts({ search: searchText })
       │   └─> GET /api/products?search=xxx
       │       └─> Backend tìm kiếm trong database
       │
       ├─> filterProductsBySearch() // Client-side filter
       ├─> filterProductsByCategory()
       ├─> filterProductsBySupplier()
       └─> sortProductsByCategory()
           │
           ▼
7. setProducts(filteredProducts)
   │
   ▼
8. Products.jsx (re-render)
   └─> <ProductTable products={filteredProducts} />
       └─> UI hiển thị kết quả tìm kiếm
```

---

### **Ví dụ 3: Import Excel**

```
1. USER ACTION
   └─> Click "Import Excel" → Chọn file
       │
       ▼
2. ImportModal.jsx
   └─> <Upload beforeUpload={onImport} />
       │
       ▼
3. Products.jsx
   └─> onImport={handleImportExcel}
       │
       ▼
4. products.hooks.jsx
   └─> handleImportExcel(file)
       ├─> FileReader.readAsArrayBuffer(file)
       ├─> XLSX.read() → Parse Excel
       ├─> jsonData.map() → parseExcelRowToProduct()
       │   └─> Validate từng dòng
       │
       ├─> Tách main products và variants
       ├─> Xử lý duplicate SKUs
       │
       ├─> Loop qua products:
       │   ├─> productService.getProductBySku() // Check tồn tại
       │   ├─> productService.createProduct() hoặc updateProduct()
       │   └─> inventoryService.adjustInventory() // Nếu có tồn kho
       │
       ├─> Loop qua variants:
       │   ├─> variantService.getProductVariants() // Check tồn tại
       │   └─> variantService.createVariant() hoặc updateVariant()
       │
       ├─> Hiển thị kết quả (success/error)
       └─> loadProducts() // Reload
```

---

## 🎯 Tóm tắt kiến trúc

### **Separation of Concerns:**

1. **Constants** (`products.constants.js`)
   - Chỉ chứa dữ liệu tĩnh
   - Không có logic

2. **Utils** (`products.utils.js`)
   - Pure functions
   - Không phụ thuộc React
   - Dễ test

3. **Hooks** (`products.hooks.jsx`)
   - State management
   - Business logic
   - API calls
   - Side effects

4. **Components** (`components/products/`)
   - Chỉ render UI
   - Nhận props, emit events
   - Không có business logic

5. **Orchestrator** (`Products.jsx`)
   - Compose components
   - Truyền props
   - Không có logic

### **Data Flow:**

```
User Action
    ↓
Component (UI)
    ↓
Hook Handler
    ↓
Service (API call)
    ↓
Backend API
    ↓
Database
    ↓
Response
    ↓
Hook (update state)
    ↓
Component (re-render)
    ↓
UI Update
```

### **Lợi ích của kiến trúc này:**

✅ **Maintainability**: Dễ bảo trì, mỗi file có trách nhiệm rõ ràng
✅ **Testability**: Utils và hooks có thể test độc lập
✅ **Reusability**: Components có thể tái sử dụng
✅ **Scalability**: Dễ thêm tính năng mới
✅ **Readability**: Code dễ đọc, dễ hiểu
✅ **Performance**: Tối ưu re-render với useMemo, useCallback

---

## 📝 Ghi chú quan trọng

1. **Debounce search**: Tự động search sau 100ms khi user ngừng gõ
2. **Client-side filtering**: Filter sau khi fetch từ API để giảm số lượng request
3. **Error handling**: Tất cả API calls đều có try-catch
4. **Loading states**: Quản lý loading state cho UX tốt hơn
5. **Form validation**: Sử dụng Ant Design Form validation
6. **Image handling**: Image URL được xử lý riêng, không overwrite nếu không có trong Excel

