# Tối ưu khung cuộn gọn & trải nghiệm chạm trên Mobile và Tablet

Chuẩn hoá toàn bộ vùng danh sách nhiều dòng trong các cửa sổ nhập liệu và bảng chọn dữ liệu vào khung cuộn cố định chiều cao, giữ nguyên khung bo góc gọn gàng và tối ưu vùng chạm cảm ứng cho điện thoại, máy tính bảng — không thêm tính năng hay nút mới.

## Xác nhận ưu tiên từ người dùng

> [!IMPORTANT]
> Kế hoạch này tuân thủ nghiêm ngặt 3 quyết định đã chốt trước khi chỉnh sửa giao diện:
> - **Trọng tâm tối ưu**: Đồng bộ khung cuộn gọn cho mọi mục nhiều dòng (tránh phình dài khi phát sinh nhiều dòng dữ liệu).
> - **Hình thức cửa sổ trên điện thoại**: Giữ nguyên khung bo góc gọn (`rounded-2xl`), chỉ tối ưu bố cục và khoảng thở bên trong.
> - **Phạm vi chức năng**: Tuyệt đối chỉ tối ưu giao diện và thao tác chạm, không thêm tính năng hay nút điều khiển mới.

---

## 1. Tổng quan & Mục tiêu

- **Vấn đề hiện tại**: Dù khung *Chi tiết khoản chi* đã có vùng cuộn cố định, nhiều vùng nhiều dòng khác trên 3 phân hệ (*Số tiền khách nhập trực tiếp*, bảng chứng từ đối soát ở chế độ xem chi tiết, bảng hàng hoá/chi phí chuyến xe, bảng chọn danh mục hàng và bảng chọn tồn kho) vẫn chưa đồng bộ chiều cao cuộn, một số ô nhập và nút xoá trong bảng còn nhỏ (28–32px) gây khó chạm trên điện thoại, và hai cửa sổ chọn hàng phụ đang dùng kiểu trượt đáy khác với khung bo góc cố định của 3 cửa sổ chính.
- **Đối tượng sử dụng**: Nhân sự vận hành kho, bán hàng và kế toán thao tác trực tiếp bằng điện thoại và máy tính bảng tại điểm giao nhận.
- **Giá trị đạt được**: Mọi cửa sổ tạo/sửa/xem và bảng chọn đều giữ bố cục ổn định, không bị phình dài đẩy thanh tổng tiền ra khỏi tầm mắt, tiêu đề bảng luôn bám đỉnh khi cuộn, và mọi ô nhập/nút bấm đều đạt chuẩn cảm ứng thoải mái.

---

## 2. Trải nghiệm người dùng & Thiết kế giao diện

### Luồng thao tác đồng nhất trên Mobile & Tablet

1. **Mở cửa sổ tạo/sửa/xem phiếu (Chuyến xe · Phiếu bán hàng · Tài chính & Cọc)**: Cửa sổ hiển thị trong khung bo góc gọn cố định chiều cao (`rounded-2xl`), phần tiêu đề trên cùng và thanh nút hành động dưới cùng luôn bám cố định.
2. **Thêm nhiều dòng khoản thu / khoản chi / chi phí**: Các vùng danh sách dòng đều nằm trong khung cuộn độc lập, tự động cuộn mượt xuống dòng mới nhất ngay khi người dùng bấm nút thêm, không đẩy khối tổng kết bên dưới trôi ra khỏi màn hình.
3. **Mở bảng chọn hàng hoá hoặc tồn kho chuyến xe**: Bảng chọn dùng cùng hệ khung bo góc cố định, vùng bảng tự giãn lấp đầy phần thân và cuộn nội bộ mượt mà, thanh tổng số lượng/tạm tính và nút xác nhận luôn nằm yên ở chân cửa sổ.
4. **Xem chi tiết chứng từ đã chốt**: Bảng chứng từ cấn trừ / chi trả có chiều cao cuộn giới hạn kèm tiêu đề cột bám đỉnh, tránh kéo dài trang khi một phiếu gắn nhiều đơn hàng hoặc phiếu cọc.

### Ngôn ngữ thị giác & Quy chuẩn cảm ứng

- **Phong cách thẩm mỹ**: Doanh nghiệp thực dụng, sạch gọn, độ nổi 1 lớp (`border-slate-200`, nền trung tính `#F6F8FB` và mặt thẻ `#FFFFFF`), màu nhấn xanh dương `#0066CC` tập trung duy nhất vào hành động chính và tab đang chọn.
- **Hệ chữ & số liệu**: Giữ nguyên cặp chữ *Be Vietnam Pro* cho nội dung tiếng Việt và *JetBrains Mono* kèm `tabular-nums` cho toàn bộ mã phiếu, ngày tháng, số lượng và số tiền để căn thẳng hàng khi cuộn.
- **Quy chuẩn vùng chạm & khoảng thở**:
  - Nút hành động chính/phụ ở chân tất cả 5 cửa sổ: chiều cao cảm ứng `44px` (`h-11`) trên mobile, chia đều chiều ngang dễ bấm bằng ngón cái; thu gọn `36px` (`h-9`) trên tablet/desktop.
  - Ô nhập liệu và nút xoá dòng bên trong bảng/danh sách: nâng kích thước chạm trên mobile lên tối thiểu `36px–40px`, giữ đệm ngoài hợp lý (`14px` mobile, `20px` tablet/desktop) để tối đa hoá không gian hiển thị dữ liệu.
  - Thanh cuộn mảnh (`asa-scroll`) kèm `overscroll-behavior: contain` để cuộn trong khung con không kéo trượt nhầm toàn bộ thân cửa sổ phía sau.

---

## 3. Các quyết định sản phẩm & Đánh đổi

- **Chuẩn hoá chiều cao khung cuộn theo nhóm nội dung**:
  - *Cách làm*: Nhóm nhập nhiều dòng theo thẻ/hàng (*Số tiền khách nhập trực tiếp*, *Chi tiết khoản chi*) giới hạn ở `max-h-[210px]` trên mobile và `max-h-[172px]` (~3 dòng) trên tablet/desktop; nhóm bảng hàng hoá/chi phí/chứng từ đối soát giới hạn ở `max-h-[230px]` trên mobile và `max-h-[260px]` trên tablet/desktop kèm tiêu đề bảng bám đỉnh (`sticky top-0`).
  - *Lý do*: Đủ nhìn rõ 3–4 dòng cùng lúc để đối chiếu, đồng thời luôn chừa chỗ hiển thị khung tổng tiền và ô ghi chú ngay trên cùng một màn hình tablet/desktop.
  - *Phương án đã cân nhắc*: Cố định chiều cao tuyệt đối (`height`) kể cả khi chỉ có 1 dòng — bị loại vì tạo khoảng trắng thừa lớn khi phiếu chỉ có 1 khoản.

- **Đồng bộ khung bo góc cho 2 cửa sổ chọn hàng phụ**:
  - *Cách làm*: Chuyển cửa sổ *Chọn nhiều hàng hoá từ danh mục* và *Chọn hàng hoá từ tồn kho chuyến xe* từ kiểu trượt đáy bo góc trên sang cùng khung bo góc 4 cạnh cố định (`rounded-2xl`) và cấu trúc cuộn thân `flex-1 min-h-0` như 3 cửa sổ chính.
  - *Lý do*: Khớp hoàn toàn lựa chọn "Khung bo góc gọn, tối ưu nội dung bên trong" và tránh lỗi nhảy khung hoặc cuộn kép trên màn hình điện thoại nhỏ.

- **Tự động cuộn tới dòng mới thêm**:
  - *Cách làm*: Áp dụng cơ chế cuộn mượt xuống đáy khung con cho cả *Số tiền khách nhập trực tiếp* (Phiếu thanh toán), *Chi tiết khoản chi* (Phiếu chi) và *Chi phí chuyến xe* (Chuyến xe).
  - *Lý do*: Khi khung đã đầy (>3 dòng), người dùng nhìn thấy ngay dòng trống vừa tạo mà không phải tự kéo xuống tìm.

---

## 4. Kiến trúc giao diện & Ánh xạ vùng cuộn *(Tham chiếu kỹ thuật)*

### Sơ đồ phân tầng khung cuộn đồng nhất cho toàn bộ 5 cửa sổ

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Khung cửa sổ cố định bo góc (rounded-2xl, h cố định theo thiết bị)   │
├──────────────────────────────────────────────────────────────────────┤
│ Tiêu đề cửa sổ + Nút đóng chuẩn chạm (shrink-0, luôn bám đỉnh)       │
├──────────────────────────────────────────────────────────────────────┤
│ Thân cửa sổ (flex-1 min-h-0 overflow-y-auto asa-scroll)              │
│  ├─ Khối thông tin chung (Đối tác, Ngày, Ghi chú / Thanh tìm kiếm)   │
│  ├─ ┌──────────────────────────────────────────────────────────────┐ │
│  │  │ Tiêu đề vùng nhiều dòng + Nút thêm (bám cố định đầu thẻ)     │ │
│  │  ├──────────────────────────────────────────────────────────────┤ │
│  │  │ Vùng cuộn độc lập (max-h giới hạn + sticky thead +           │ │
│  │  │ overscroll-contain + tự cuộn xuống đáy khi thêm dòng)        │ │
│  │  └──────────────────────────────────────────────────────────────┘ │
│  └─ Khối tổng hợp số liệu (luôn gọn gàng ngay bên dưới vùng cuộn)    │
├──────────────────────────────────────────────────────────────────────┤
│ Chân cửa sổ (shrink-0 · Nút Hủy / Lưu cao 44px trên mobile)          │
└──────────────────────────────────────────────────────────────────────┘
```

### Bản đồ đồng bộ vùng nhiều dòng & tương tác theo phân hệ

| Phân hệ | Cửa sổ | Vùng nhiều dòng được đồng bộ khung cuộn | Cơ chế tương tác & chạm |
| :--- | :--- | :--- | :--- |
| **Tài chính & Cọc** | Cửa sổ Chứng từ | *Số tiền khách nhập trực tiếp* (Phiếu thanh toán) | Giới hạn `max-h` tương đương *Chi tiết khoản chi*, tự cuộn xuống đáy khi bấm *Thêm dòng thu*, nâng vùng chạm ô nhập & nút xoá |
| **Tài chính & Cọc** | Cửa sổ Chứng từ | *Chi tiết khoản chi* (Phiếu chi) | Giữ nguyên vùng cuộn cố định, đồng bộ cỡ nút xoá & ô nhập trên mobile |
| **Tài chính & Cọc** | Cửa sổ Chứng từ | *Chứng từ đối soát / Cần chi trả / Gắn phiếu bán* (cả chế độ Sửa & Xem chi tiết) | Bọc `max-h` đồng bộ kèm tiêu đề cột `sticky top-0`, tăng đệm hàng và vùng bấm ô chọn |
| **Chuyến xe** | Cửa sổ Chuyến xe | *Danh sách hàng hoá* (Tab 1) & *Chi phí chuyến xe* (Tab 2) | Chuẩn hoá `max-h` gọn, tự cuộn xuống dòng chi phí mới khi bấm *Thêm chi phí*, đồng bộ kích thước nút/ô nhập cảm ứng và chân cửa sổ |
| **Chuyến xe** | Bảng chọn hàng từ danh mục | Bảng danh mục hàng hoá + dòng Rác huỷ chung | Đồng bộ khung bo góc 4 cạnh cố định, bảng giãn cuộn mượt không tràn viền, nút chân chuẩn `44px` trên mobile |
| **Phiếu bán hàng** | Cửa sổ Phiếu bán hàng | *Danh sách hàng hoá* | Chuẩn hoá `max-h` gọn, tăng vùng chạm ô nhập SL/đơn giá/nút xoá và nút chân `44px` trên mobile |
| **Phiếu bán hàng** | Bảng chọn tồn kho chuyến xe | Bảng lô hàng tồn kho khả dụng | Đồng bộ khung bo góc 4 cạnh cố định, bảng cuộn nội bộ trọn vẹn phần thân, tối ưu khối tổng tạm tính và nút chân trên mobile |

> [!NOTE]
> Toàn bộ logic tính toán (tồn kho, cấn trừ cọc/thu, đối soát phiếu chi, lưu dữ liệu `localStorage`) và cấu trúc màn hình chính được giữ nguyên 100% — chỉ tinh chỉnh giao diện bên trong các cửa sổ để mượt, gọn và nhất quán trên mobile và tablet.
