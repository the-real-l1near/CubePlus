# Rubik Smart Trainer

Ứng dụng Windows hướng dẫn giải Rubik 3x3, kết nối với GAN iCarry 4 qua Bluetooth và cập nhật trạng thái cube theo thời gian thực.

## 1. Mục tiêu

- Hiển thị Rubik 3D trên desktop.
- Kết nối và đọc dữ liệu xoay từ GAN iCarry 4.
- Đồng bộ cube thật với cube ảo trong ứng dụng.
- Hướng dẫn người dùng thực hiện từng bước giải.
- Phát hiện thao tác sai và báo lệch trạng thái.

## 2. Phạm vi MVP

MVP cần hoàn thành được các chức năng sau:

- Mở ứng dụng Windows.
- Hiển thị cube 3D 3x3.
- Chạy animation theo chuỗi notation, ví dụ `R U R' U'`.
- Kết nối GAN iCarry 4.
- Nhận move từ cube thật.
- Cập nhật state và animation của cube ảo.
- Reset cube về trạng thái solved.
- Hiển thị một bài hướng dẫn đơn giản theo từng bước.

Chưa làm trong MVP:

- Đăng nhập và đồng bộ cloud.
- Bảng xếp hạng.
- Nhiều loại cube khác nhau.
- Solver tối ưu nâng cao.
- Hệ thống bài học quá phức tạp.

## 3. Công nghệ dự kiến

| Thành phần | Công nghệ |
|---|---|
| Desktop app | Tauri |
| Frontend | React + TypeScript |
| Cube 3D | `cubing.js` |
| Native Bluetooth | Rust + Windows Bluetooth API |
| GAN protocol | Driver BLE riêng cho GAN Gen4 |
| Kiểm thử | Vitest / Rust tests |
| Đóng gói | Tauri bundler |

## 4. Kiến trúc tổng quan

```text
GAN iCarry 4
    │ Bluetooth LE
    ▼
Rust BLE Layer
    │ decoded moves
    ▼
Tauri Commands / Events
    │ R, U', F2...
    ▼
Frontend Move Parser
    ▼
CubeState Engine ───► 3D Cube Viewer
    │
    ▼
Tutorial Engine / Solver
```

## 5. Kế hoạch triển khai

### Phase 0 — Khởi tạo project

- [ ] Tạo repository.
- [ ] Khởi tạo Tauri + React + TypeScript.
- [ ] Thiết lập formatter và linter.
- [ ] Tạo cấu trúc thư mục frontend/backend.
- [ ] Thêm README và hướng dẫn chạy project.

### Phase 1 — Cube 3D

- [ ] Render Rubik 3x3.
- [ ] Thêm camera, zoom và thao tác xoay góc nhìn.
- [ ] Chạy animation cho một move.
- [ ] Chạy animation cho algorithm.
- [ ] Thêm nút reset cube.
- [ ] Thêm input notation để test thủ công.

### Phase 2 — Cube state engine

- [ ] Định nghĩa format state của cube.
- [ ] Parse `R`, `R'`, `R2` và các move cơ bản.
- [ ] Áp dụng move vào state.
- [ ] Đồng bộ state với cube 3D.
- [ ] Kiểm tra trạng thái solved.
- [ ] Viết unit test cho toàn bộ move.

### Phase 3 — Prototype Bluetooth

- [ ] Liệt kê thiết bị BLE trên Windows.
- [ ] Cho người dùng chọn GAN iCarry 4.
- [ ] Kết nối và ngắt kết nối.
- [ ] Đọc service và characteristic.
- [ ] Hiển thị log BLE để debug.
- [ ] Xác định cách lấy device identifier/MAC cần thiết.

### Phase 4 — GAN iCarry 4 driver

- [ ] Xác định protocol generation của iCarry 4.
- [ ] Xử lý key/encryption của protocol.
- [ ] Giải mã packet từ cube.
- [ ] Chuyển packet thành notation move.
- [ ] Xử lý move kép và move ngược.
- [ ] Xử lý packet bị mất hoặc nhận trùng.
- [ ] Reconnect khi mất Bluetooth.

### Phase 5 — Đồng bộ cube thật và cube ảo

- [ ] Nhận move từ Rust và gửi event lên frontend.
- [ ] Áp dụng move vào `CubeState`.
- [ ] Chạy animation tương ứng.
- [ ] Hiển thị move history.
- [ ] Reset state.
- [ ] Nhập scramble ban đầu.
- [ ] Calibration orientation.
- [ ] Phát hiện state không hợp lệ hoặc bị lệch.

### Phase 6 — Tutorial mode

- [ ] Tạo model cho bài học.
- [ ] Hiển thị bước hiện tại.
- [ ] Highlight mặt cần xoay.
- [ ] Chờ move đúng từ cube thật.
- [ ] Báo move đúng/sai.
- [ ] Cho phép bỏ qua hoặc quay lại bước.
- [ ] Hiển thị tiến độ.

### Phase 7 — Solver và practice

- [ ] Sinh scramble.
- [ ] Nhập scramble thủ công.
- [ ] Tạo solution từ state hiện tại.
- [ ] Chia solution thành từng bước.
- [ ] Thêm chế độ luyện tập.
- [ ] Lưu lịch sử các lần luyện tập cục bộ.

### Phase 8 — Hoàn thiện ứng dụng

- [ ] Thiết kế Home, Connect, Learn, Practice và Settings.
- [ ] Thêm thông báo lỗi dễ hiểu.
- [ ] Thêm Bluetooth diagnostics.
- [ ] Test xoay nhanh và xoay liên tục.
- [ ] Test reconnect.
- [ ] Test nhiều orientation.
- [ ] Build installer Windows.
- [ ] Viết tài liệu sử dụng.

## 6. Cấu trúc thư mục dự kiến

```text
src/
├─ components/
│  ├─ CubeViewer/
│  ├─ MoveControls/
│  └─ ConnectionStatus/
├─ features/
│  ├─ tutorial/
│  ├─ practice/
│  └─ bluetooth/
├─ cube/
│  ├─ CubeState.ts
│  ├─ notation.ts
│  └─ algorithms.ts
├─ services/
│  └─ tauriBridge.ts
└─ App.tsx

src-tauri/
├─ src/
│  ├─ bluetooth/
│  │  ├─ device.rs
│  │  ├─ gan_protocol.rs
│  │  └─ decoder.rs
│  ├─ commands.rs
│  └─ main.rs
└─ Cargo.toml
```

## 7. Tiêu chí hoàn thành MVP

- [ ] App chạy được trên Windows.
- [ ] Cube 3D hiển thị đúng.
- [ ] Các move cơ bản cập nhật state chính xác.
- [ ] Kết nối được GAN iCarry 4.
- [ ] Xoay cube thật tạo đúng move trên app.
- [ ] App không bị crash khi mất kết nối.
- [ ] Người dùng hoàn thành được ít nhất một bài hướng dẫn.

## 8. Rủi ro kỹ thuật

### GAN protocol

Protocol của GAN không hoàn toàn công khai và dữ liệu có thể được mã hóa theo từng thiết bị. Đây là phần cần prototype sớm nhất.

### Bluetooth trên Windows

Kết nối BLE có thể phụ thuộc driver, quyền Bluetooth, firmware và việc cube đang bị app khác kết nối.

### Đồng bộ state

Nếu bỏ lỡ packet hoặc cube bắt đầu ở orientation khác, state ảo có thể lệch. Cần có reset, calibration và move history recovery.

## 9. Thứ tự ưu tiên

```text
Cube 3D
  → CubeState
  → Bluetooth connection
  → GAN packet decoder
  → Real-time sync
  → Tutorial
  → Solver
  → UI polish
```

## 10. Việc cần làm đầu tiên

1. Khởi tạo Tauri + React + TypeScript.
2. Tạo màn hình hiển thị cube 3D.
3. Cho phép nhập và chạy algorithm thủ công.
4. Viết test cho `CubeState`.
5. Tạo prototype Windows BLE để kiểm tra GAN iCarry 4.

