/* ASA Rich Test Data Seeder (per-key safe merge by unique code) */
(function () {

  function mergeByCode(existing, additions) {
    const arr = Array.isArray(existing) ? [...existing] : [];
    const seen = new Set(arr.map(x => x && x.code).filter(Boolean));
    for (const item of additions) {
      if (item && item.code && !seen.has(item.code)) {
        seen.add(item.code);
        arr.push(item);
      }
    }
    return arr;
  }

  // 1. TRIPS (Chuyến xe / Phiếu mua hàng cho cả 6 NCC)
  const EXTRA_TRIPS = [
    {
      id: 901, code: "CX-20261207-11", date: "2026-12-07", dateLabel: "07/12/2026 · 09:30",
      supplier: "Vựa Rau củ Sạch Bảo Lộc", region: "Lâm Đồng", plate: "49C-309.12", creator: "Nguyễn Văn An",
      items: [
        { catalogCode: "HH-022", name: "Cà chua Beef Đà Lạt", userCode: "CC-BL-01", qty: 1800, price: 22000, sold: 600, waste: 20 },
        { catalogCode: "HH-025", name: "Bắp cải tím Đà Lạt", userCode: "BC-BL-02", qty: 1500, price: 16000, sold: 500, waste: 15 },
        { catalogCode: "HH-031", name: "Ớt chuông đỏ Đà Lạt", userCode: "OC-BL-03", qty: 900, price: 38000, sold: 300, waste: 10 }
      ],
      expenses: [
        { id: 9101, category: "Cước vận chuyển", desc: "Xe tải lạnh Bảo Lộc → Thủ Đức", amount: 3100000, note: "" },
        { id: 9102, category: "Phí bốc xếp", desc: "Bốc xếp hàng tại kho", amount: 650000, note: "" }
      ]
    },
    {
      id: 902, code: "CX-20261207-12", date: "2026-12-07", dateLabel: "07/12/2026 · 10:15",
      supplier: "Công ty Thực phẩm Đại Dương", region: "Bà Rịa - VT", plate: "72C-188.45", creator: "Trần Minh Quân",
      items: [
        { catalogCode: "HH-019", name: "Tôm thẻ chân trắng size 40", userCode: "TT-DD-40", qty: 1400, price: 135000, sold: 400, waste: 5 },
        { catalogCode: "HH-034", name: "Dưa lưới ruột cam", userCode: "DL-DD-04", qty: 1100, price: 46000, sold: 350, waste: 10 }
      ],
      expenses: [
        { id: 9201, category: "Bảo quản lạnh", desc: "Đá vảy & thùng xốp giữ lạnh", amount: 2200000, note: "" }
      ]
    },
    {
      id: 903, code: "CX-20261206-13", date: "2026-12-06", dateLabel: "06/12/2026 · 14:20",
      supplier: "Công ty Nông sản Minh Phát", region: "Tiền Giang", plate: "63C-412.77", creator: "Nguyễn Văn An",
      items: [
        { catalogCode: "HH-040", name: "Cam sành Vĩnh Long", userCode: "CS-MP-01", qty: 2800, price: 19000, sold: 900, waste: 25 },
        { catalogCode: "HH-046", name: "Mít Thái siêu sớm", userCode: "MT-MP-02", qty: 2200, price: 26000, sold: 800, waste: 20 }
      ],
      expenses: [
        { id: 9301, category: "Cước vận chuyển", desc: "Xe tải 8T Tiền Giang → TP.HCM", amount: 2800000, note: "" }
      ]
    },
    {
      id: 904, code: "CX-20261205-14", date: "2026-12-05", dateLabel: "05/12/2026 · 07:45",
      supplier: "HTX Nông sản Xanh Đà Lạt", region: "Lâm Đồng", plate: "49C-556.01", creator: "Lê Thu Hà",
      items: [
        { catalogCode: "HH-049", name: "Dâu tây giống Nhật", userCode: "DT-DL-01", qty: 650, price: 145000, sold: 250, waste: 8 },
        { catalogCode: "HH-052", name: "Cải bó xôi hữu cơ", userCode: "CB-DL-02", qty: 1200, price: 32000, sold: 400, waste: 12 }
      ],
      expenses: [
        { id: 9401, category: "Cước vận chuyển", desc: "Xe lạnh chuyên dụng", amount: 4200000, note: "" },
        { id: 9402, category: "Cầu đường & bến bãi", desc: "Trạm thu phí QL20", amount: 380000, note: "" }
      ]
    },
    {
      id: 905, code: "CX-20261205-15", date: "2026-12-05", dateLabel: "05/12/2026 · 13:10",
      supplier: "Trang trại Trái cây Phương Nam", region: "Đồng Nai", plate: "60C-774.20", creator: "Trần Minh Quân",
      items: [
        { catalogCode: "HH-043", name: "Măng cụt Lái Thiêu", userCode: "MC-PN-01", qty: 1100, price: 72000, sold: 400, waste: 15 },
        { catalogCode: "HH-037", name: "Nho xanh Ninh Thuận", userCode: "NX-PN-02", qty: 950, price: 65000, sold: 350, waste: 10 }
      ],
      expenses: [
        { id: 9501, category: "Cước vận chuyển", desc: "Vận chuyển Đồng Nai → Kho Q.7", amount: 1950000, note: "" }
      ]
    },
    {
      id: 906, code: "CX-20261204-16", date: "2026-12-04", dateLabel: "04/12/2026 · 16:00",
      supplier: "Kho lạnh Thuỷ sản Cửu Long", region: "Cần Thơ", plate: "65C-889.31", creator: "Lê Thu Hà",
      items: [
        { catalogCode: "HH-019", name: "Tôm thẻ chân trắng size 40", userCode: "TT-CL-42", qty: 1600, price: 135000, sold: 700, waste: 0 }
      ],
      expenses: [
        { id: 9601, category: "Bảo quản lạnh", desc: "Xe đông lạnh -18°C Cần Thơ → HCM", amount: 4800000, note: "" }
      ]
    },
    {
      id: 907, code: "CX-20261203-17", date: "2026-12-03", dateLabel: "03/12/2026 · 08:50",
      supplier: "Vựa Rau củ Sạch Bảo Lộc", region: "Lâm Đồng", plate: "49C-118.90", creator: "Nguyễn Văn An",
      items: [
        { catalogCode: "HH-028", name: "Khoai tây vàng loại 1", userCode: "KT-BL-01", qty: 2400, price: 22000, sold: 1100, waste: 20 },
        { catalogCode: "HH-022", name: "Cà chua Beef Đà Lạt", userCode: "CC-BL-05", qty: 1300, price: 22000, sold: 500, waste: 15 }
      ],
      expenses: [
        { id: 9701, category: "Cước vận chuyển", desc: "Chuyến xe Bảo Lộc", amount: 2900000, note: "" }
      ]
    },
    {
      id: 908, code: "CX-20261202-18", date: "2026-12-02", dateLabel: "02/12/2026 · 11:00",
      supplier: "Công ty Thực phẩm Đại Dương", region: "Bà Rịa - VT", plate: "72C-602.15", creator: "Trần Minh Quân",
      items: [
        { catalogCode: "HH-034", name: "Dưa lưới ruột cam", userCode: "DL-DD-08", qty: 1500, price: 46000, sold: 600, waste: 10 },
        { catalogCode: "HH-001", name: "Bơ sáp Booth loại 1", userCode: "BO-DD-02", qty: 1000, price: 42000, sold: 400, waste: 10 }
      ],
      expenses: [
        { id: 9801, category: "Cước vận chuyển", desc: "Xe tải lạnh Vũng Tàu", amount: 2300000, note: "" }
      ]
    },
    {
      id: 909, code: "CX-20261207-21", date: "2026-12-07", dateLabel: "07/12/2026 · 08:20",
      supplier: "Siêu thị Thực phẩm Sạch GreenMart", region: "Q.1, TP.HCM", plate: "51D-221.08", creator: "Nguyễn Văn An",
      items: [
        { catalogCode: "HH-001", name: "Bơ sáp Booth loại 1", userCode: "BO-GM-01", qty: 800, price: 42000, sold: 200, waste: 5 },
        { catalogCode: "HH-012", name: "Thanh long ruột đỏ loại A", userCode: "TL-GM-02", qty: 1000, price: 24000, sold: 300, waste: 8 }
      ],
      expenses: [
        { id: 9901, category: "Cước vận chuyển", desc: "Chuyến giao nhận GreenMart Q.1", amount: 1500000, note: "" }
      ]
    },
    {
      id: 910, code: "CX-20261206-22", date: "2026-12-06", dateLabel: "06/12/2026 · 14:40",
      supplier: "Siêu thị Thực phẩm Sạch GreenMart", region: "Q.1, TP.HCM", plate: "51D-221.08", creator: "Lê Thu Hà",
      items: [
        { catalogCode: "HH-022", name: "Cà chua Beef Đà Lạt", userCode: "CC-GM-03", qty: 1200, price: 22000, sold: 400, waste: 10 }
      ],
      expenses: [
        { id: 9902, category: "Phí bốc xếp", desc: "Bốc xếp tại kho GreenMart", amount: 600000, note: "" }
      ]
    },
    {
      id: 911, code: "CX-20261207-23", date: "2026-12-07", dateLabel: "07/12/2026 · 09:00",
      supplier: "Chuỗi Cửa hàng Trái cây Minh Tâm", region: "Bình Thạnh", plate: "51C-409.11", creator: "Trần Minh Quân",
      items: [
        { catalogCode: "HH-005", name: "Xoài cát Hoà Lộc loại 1", userCode: "XO-MT-01", qty: 900, price: 44000, sold: 250, waste: 6 }
      ],
      expenses: [
        { id: 9903, category: "Cước vận chuyển", desc: "Chuyến xe Minh Tâm Bình Thạnh", amount: 1100000, note: "" }
      ]
    },
    {
      id: 912, code: "CX-20261207-24", date: "2026-12-07", dateLabel: "07/12/2026 · 10:30",
      supplier: "Nhà phân phối Nông sản Hoàng Gia", region: "Thủ Đức", plate: "51C-778.32", creator: "Nguyễn Văn An",
      items: [
        { catalogCode: "HH-008", name: "Sầu riêng Ri6 cơm vàng", userCode: "SR-HG-01", qty: 650, price: 68000, sold: 200, waste: 5 }
      ],
      expenses: [
        { id: 9904, category: "Cước vận chuyển", desc: "Xe tải Thủ Đức", amount: 1400000, note: "" }
      ]
    },
    {
      id: 913, code: "CX-20261207-25", date: "2026-12-07", dateLabel: "07/12/2026 · 11:15",
      supplier: "Công ty TNHH Bếp Việt Catering", region: "Tân Bình", plate: "51D-515.60", creator: "Lê Thu Hà",
      items: [
        { catalogCode: "HH-025", name: "Bắp cải tím Đà Lạt", userCode: "BC-BV-01", qty: 1400, price: 16000, sold: 500, waste: 10 }
      ],
      expenses: [
        { id: 9905, category: "Cước vận chuyển", desc: "Giao hàng Tân Bình", amount: 900000, note: "" }
      ]
    },
    {
      id: 914, code: "CX-20261207-26", date: "2026-12-07", dateLabel: "07/12/2026 · 13:00",
      supplier: "Hệ thống FreshFarm Organic", region: "Q.7, TP.HCM", plate: "51C-902.44", creator: "Trần Minh Quân",
      items: [
        { catalogCode: "HH-034", name: "Dưa lưới ruột cam", userCode: "DL-FF-01", qty: 700, price: 46000, sold: 200, waste: 5 }
      ],
      expenses: [
        { id: 9906, category: "Bảo quản lạnh", desc: "Xe lạnh giao Q.7", amount: 1200000, note: "" }
      ]
    }
  ];

  // 2. SALES ORDERS (Phiếu bán hàng — đa số Chưa thanh toán để test)
  const EXTRA_ORDERS = [
    {
      id: 801, code: "PBH-20261207-12", status: "Chưa thanh toán",
      customer: "Siêu thị Thực phẩm Sạch GreenMart", customerSub: "0903 418 290 · Q.1, TP.HCM",
      date: "2026-12-07", dateLabel: "07/12/2026", creator: "Nguyễn Văn An",
      note: "Giao sáng cho chuỗi Q.1 & Q.3",
      items: [
        { itemCode: "HH-022", itemName: "Cà chua Beef Đà Lạt", tripCode: "CX-20261207-11", supplierCode: "NCC-05", supplierName: "Vựa Rau củ Sạch Bảo Lộc", qty: 600, price: 32000 },
        { itemCode: "HH-025", itemName: "Bắp cải tím Đà Lạt", tripCode: "CX-20261207-11", supplierCode: "NCC-05", supplierName: "Vựa Rau củ Sạch Bảo Lộc", qty: 500, price: 24000 }
      ]
    },
    {
      id: 802, code: "PBH-20261205-13", status: "Chưa thanh toán",
      customer: "Siêu thị Thực phẩm Sạch GreenMart", customerSub: "0903 418 290 · Q.1, TP.HCM",
      date: "2026-12-05", dateLabel: "05/12/2026", creator: "Lê Thu Hà",
      note: "Đơn bổ sung cuối tuần",
      items: [
        { itemCode: "HH-049", itemName: "Dâu tây giống Nhật", tripCode: "CX-20261205-14", supplierCode: "NCC-01", supplierName: "HTX Nông sản Xanh Đà Lạt", qty: 250, price: 175000 }
      ]
    },
    {
      id: 803, code: "PBH-20261206-14", status: "Chưa thanh toán",
      customer: "Chuỗi Cửa hàng Trái cây Minh Tâm", customerSub: "0918 772 104 · Bình Thạnh",
      date: "2026-12-06", dateLabel: "06/12/2026", creator: "Trần Minh Quân",
      note: "Giao cửa hàng Bình Thạnh",
      items: [
        { itemCode: "HH-040", itemName: "Cam sành Vĩnh Long", tripCode: "CX-20261206-13", supplierCode: "NCC-02", supplierName: "Công ty Nông sản Minh Phát", qty: 900, price: 27000 },
        { itemCode: "HH-046", itemName: "Mít Thái siêu sớm", tripCode: "CX-20261206-13", supplierCode: "NCC-02", supplierName: "Công ty Nông sản Minh Phát", qty: 800, price: 36000 }
      ]
    },
    {
      id: 804, code: "PBH-20261205-15", status: "Chưa thanh toán",
      customer: "Chuỗi Cửa hàng Trái cây Minh Tâm", customerSub: "0918 772 104 · Bình Thạnh",
      date: "2026-12-05", dateLabel: "05/12/2026", creator: "Nguyễn Văn An",
      note: "Lô măng cụt & nho xanh",
      items: [
        { itemCode: "HH-043", itemName: "Măng cụt Lái Thiêu", tripCode: "CX-20261205-15", supplierCode: "NCC-03", supplierName: "Trang trại Trái cây Phương Nam", qty: 400, price: 92000 }
      ]
    },
    {
      id: 805, code: "PBH-20261206-16", status: "Chưa thanh toán",
      customer: "Nhà phân phối Nông sản Hoàng Gia", customerSub: "0982 311 456 · Thủ Đức",
      date: "2026-12-06", dateLabel: "06/12/2026", creator: "Nguyễn Văn An",
      note: "Giao kho Thủ Đức",
      items: [
        { itemCode: "HH-019", itemName: "Tôm thẻ chân trắng size 40", tripCode: "CX-20261207-12", supplierCode: "NCC-06", supplierName: "Công ty Thực phẩm Đại Dương", qty: 400, price: 160000 }
      ]
    },
    {
      id: 806, code: "PBH-20261204-17", status: "Chưa thanh toán",
      customer: "Nhà phân phối Nông sản Hoàng Gia", customerSub: "0982 311 456 · Thủ Đức",
      date: "2026-12-04", dateLabel: "04/12/2026", creator: "Lê Thu Hà",
      note: "Lô tôm thẻ Cửu Long",
      items: [
        { itemCode: "HH-019", itemName: "Tôm thẻ chân trắng size 40", tripCode: "CX-20261204-16", supplierCode: "NCC-04", supplierName: "Kho lạnh Thuỷ sản Cửu Long", qty: 500, price: 158000 }
      ]
    },
    {
      id: 807, code: "PBH-20261207-18", status: "Chưa thanh toán",
      customer: "Công ty TNHH Bếp Việt Catering", customerSub: "0934 609 112 · Tân Bình",
      date: "2026-12-07", dateLabel: "07/12/2026", creator: "Trần Minh Quân",
      note: "Giao bếp ăn công nghiệp Tân Bình",
      items: [
        { itemCode: "HH-031", itemName: "Ớt chuông đỏ Đà Lạt", tripCode: "CX-20261207-11", supplierCode: "NCC-05", supplierName: "Vựa Rau củ Sạch Bảo Lộc", qty: 300, price: 48000 },
        { itemCode: "HH-052", itemName: "Cải bó xôi hữu cơ", tripCode: "CX-20261205-14", supplierCode: "NCC-01", supplierName: "HTX Nông sản Xanh Đà Lạt", qty: 400, price: 42000 }
      ]
    },
    {
      id: 808, code: "PBH-20261207-19", status: "Chưa thanh toán",
      customer: "Hệ thống FreshFarm Organic", customerSub: "0977 204 889 · Q.7, TP.HCM",
      date: "2026-12-07", dateLabel: "07/12/2026", creator: "Nguyễn Văn An",
      note: "Giao cửa hàng Phú Mỹ Hưng",
      items: [
        { itemCode: "HH-034", itemName: "Dưa lưới ruột cam", tripCode: "CX-20261207-12", supplierCode: "NCC-06", supplierName: "Công ty Thực phẩm Đại Dương", qty: 350, price: 58000 },
        { itemCode: "HH-037", itemName: "Nho xanh Ninh Thuận", tripCode: "CX-20261205-15", supplierCode: "NCC-03", supplierName: "Trang trại Trái cây Phương Nam", qty: 350, price: 82000 }
      ]
    },
    {
      id: 809, code: "PBH-20261203-20", status: "Chưa thanh toán",
      customer: "Hệ thống FreshFarm Organic", customerSub: "0977 204 889 · Q.7, TP.HCM",
      date: "2026-12-03", dateLabel: "03/12/2026", creator: "Lê Thu Hà",
      note: "Rau củ sạch tuần 1",
      items: [
        { itemCode: "HH-028", itemName: "Khoai tây vàng loại 1", tripCode: "CX-20261203-17", supplierCode: "NCC-05", supplierName: "Vựa Rau củ Sạch Bảo Lộc", qty: 1100, price: 31000 }
      ]
    },
    {
      id: 810, code: "PBH-20261202-21", status: "Đã thanh toán",
      customer: "Hệ thống FreshFarm Organic", customerSub: "0977 204 889 · Q.7, TP.HCM",
      date: "2026-12-02", dateLabel: "02/12/2026", creator: "Trần Minh Quân",
      note: "Đã thanh toán chuyển khoản",
      items: [
        { itemCode: "HH-001", itemName: "Bơ sáp Booth loại 1", tripCode: "CX-20261202-18", supplierCode: "NCC-06", supplierName: "Công ty Thực phẩm Đại Dương", qty: 400, price: 55000 }
      ]
    }
  ];

  // 3. VOUCHERS (Đặt cọc, Phiếu thu tiền, Phiếu thanh toán, Phiếu chi)
  const EXTRA_VOUCHERS = [
    // --- Đặt cọc bổ sung ---
    {
      id: 9101, type: "deposit", code: "PDC-20261207-10", status: "Đã cọc", used: false,
      customer: "Nhà phân phối Nông sản Hoàng Gia", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 45000000, diff: 0, note: "Đặt cọc lô tôm thẻ đầu tuần", creator: "Nguyễn Văn An"
    },
    {
      id: 9102, type: "deposit", code: "PDC-20261206-11", status: "Đã cọc", used: false,
      customer: "Nhà phân phối Nông sản Hoàng Gia", date: "2026-12-06", dateLabel: "06/12/2026",
      amount: 25000000, diff: 0, note: "Đặt cọc bổ sung kho Thủ Đức", creator: "Lê Thu Hà"
    },
    {
      id: 9103, type: "deposit", code: "PDC-20261207-12", status: "Đã cọc", used: false,
      customer: "Hệ thống FreshFarm Organic", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 30000000, diff: 0, note: "Đặt cọc trước lô dưa lưới & nho xanh", creator: "Trần Minh Quân"
    },
    // --- Phiếu thu tiền chưa sử dụng (hiện ở tab Phiếu thu tiền + Danh sách chứng từ) ---
    {
      id: 9201, type: "receipt", code: "PT-20261207-01", status: "Đã thu", used: false,
      customer: "Siêu thị Thực phẩm Sạch GreenMart", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 25000000, diff: 0, sourceVoucherCode: "", note: "Khách chuyển khoản trước Vietcombank", creator: "Nguyễn Văn An"
    },
    {
      id: 9202, type: "receipt", code: "PT-20261206-02", status: "Đã thu", used: false,
      customer: "Siêu thị Thực phẩm Sạch GreenMart", date: "2026-12-06", dateLabel: "06/12/2026",
      amount: 15000000, diff: 0, sourceVoucherCode: "", note: "Thu tiền mặt tại kho Q.1", creator: "Lê Thu Hà"
    },
    {
      id: 9203, type: "receipt", code: "PT-20261207-03", status: "Đã thu", used: false,
      customer: "Chuỗi Cửa hàng Trái cây Minh Tâm", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 18500000, diff: 0, sourceVoucherCode: "", note: "Khách chuyển khoản Techcombank", creator: "Trần Minh Quân"
    },
    {
      id: 9204, type: "receipt", code: "PT-20261206-04", status: "Đã thu", used: false,
      customer: "Nhà phân phối Nông sản Hoàng Gia", date: "2026-12-06", dateLabel: "06/12/2026",
      amount: 32000000, diff: 0, sourceVoucherCode: "", note: "Thu tiền mặt đặt trước đơn tôm", creator: "Nguyễn Văn An"
    },
    {
      id: 9205, type: "receipt", code: "PT-20261207-05", status: "Đã thu", used: false,
      customer: "Công ty TNHH Bếp Việt Catering", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 22000000, diff: 0, sourceVoucherCode: "", note: "Chuyển khoản ACB thanh toán đợt 1", creator: "Lê Thu Hà"
    },
    {
      id: 9206, type: "receipt", code: "PT-20261207-06", status: "Đã thu", used: false,
      customer: "Hệ thống FreshFarm Organic", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 19000000, diff: 0, sourceVoucherCode: "", note: "Thu tiền khách hàng đợt sáng", creator: "Trần Minh Quân"
    },
    // --- Phiếu thanh toán bổ sung (hiển thị trong Phiếu chi -> Phiếu thanh toán) ---
    {
      id: 9301, type: "payment", code: "PTT-20261207-03", status: "Đã thanh toán", disbursed: false,
      customer: "Siêu thị Thực phẩm Sạch GreenMart", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 42500000, depositApplied: 20000000, receiptApplied: 0, customerPaidAmount: 22500000,
      diff: 22500000, surplusAction: "none", note: "Thanh toán lô rau củ đầu tuần", creator: "Nguyễn Văn An",
      appliedDeposits: [], paidOrders: []
    },
    {
      id: 9302, type: "payment", code: "PTT-20261206-04", status: "Đã thanh toán", disbursed: false,
      customer: "Siêu thị Thực phẩm Sạch GreenMart", date: "2026-12-06", dateLabel: "06/12/2026",
      amount: 31800000, depositApplied: 0, receiptApplied: 0, customerPaidAmount: 31800000,
      diff: 31800000, surplusAction: "none", note: "Thanh toán chuyển khoản đơn cuối tuần", creator: "Lê Thu Hà",
      appliedDeposits: [], paidOrders: []
    },
    {
      id: 9303, type: "payment", code: "PTT-20261207-05", status: "Đã thanh toán", disbursed: false,
      customer: "Công ty TNHH Bếp Việt Catering", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 53270000, depositApplied: 30000000, receiptApplied: 0, customerPaidAmount: 23270000,
      diff: 23270000, surplusAction: "none", note: "Thanh toán đơn bếp ăn tháng 12", creator: "Trần Minh Quân",
      appliedDeposits: [], paidOrders: []
    },
    {
      id: 9304, type: "payment", code: "PTT-20261206-06", status: "Đã thanh toán", disbursed: false,
      customer: "Hệ thống FreshFarm Organic", date: "2026-12-06", dateLabel: "06/12/2026",
      amount: 22000000, depositApplied: 0, receiptApplied: 0, customerPaidAmount: 22000000,
      diff: 22000000, surplusAction: "none", note: "Thanh toán lô bơ sáp Phú Mỹ Hưng", creator: "Nguyễn Văn An",
      appliedDeposits: [], paidOrders: []
    },
    {
      id: 9305, type: "payment", code: "PTT-20261207-07", status: "Đã thanh toán", disbursed: false,
      customer: "Chuỗi Cửa hàng Trái cây Minh Tâm", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 36800000, depositApplied: 15000000, receiptApplied: 0, customerPaidAmount: 21800000,
      diff: 21800000, surplusAction: "none", note: "Thanh toán lô măng cụt Bình Thạnh", creator: "Trần Minh Quân",
      appliedDeposits: [], paidOrders: []
    },
    {
      id: 9306, type: "payment", code: "PTT-20261207-08", status: "Đã thanh toán", disbursed: false,
      customer: "Nhà phân phối Nông sản Hoàng Gia", date: "2026-12-07", dateLabel: "07/12/2026",
      amount: 64000000, depositApplied: 20000000, receiptApplied: 0, customerPaidAmount: 44000000,
      diff: 44000000, surplusAction: "none", note: "Thanh toán lô tôm thẻ Thủ Đức", creator: "Lê Thu Hà",
      appliedDeposits: [], paidOrders: []
    },
    // --- Phiếu chi mẫu ---
    {
      id: 9401, type: "disburse", code: "PC-20261205-03", status: "Hoàn tất",
      customer: "Công ty Nông sản Minh Phát", date: "2026-12-05", dateLabel: "05/12/2026",
      amount: 82900000, depositApplied: 82900000, diff: 0,
      reason: "Chi từ Đặt cọc / Phiếu thanh toán / Phiếu mua hàng",
      note: "Chi thanh toán tiền mua hàng chuyến xe CX-20261204-05", creator: "Nguyễn Văn An",
      appliedDeposits: [
        { sourceType: "trip", sourceLabel: "Phiếu mua hàng", code: "CX-20261204-05", date: "04/12/2026", amount: 82900000, note: "Chuyến xe 51C-842.19" }
      ]
    }
  ];

  const extraUnpaid = EXTRA_ORDERS
    .filter(o => o.status !== "Đã thanh toán")
    .map(o => ({
      code: o.code,
      customer: o.customer,
      date: o.dateLabel,
      totalSell: o.items.reduce((s, it) => s + it.qty * it.price, 0),
      paid: false
    }));

  // Always expose extras so first-visit pages merge them cleanly
  window._ASA_EXTRA_TRIPS = EXTRA_TRIPS;
  window._ASA_EXTRA_ORDERS = EXTRA_ORDERS;
  window._ASA_EXTRA_UNPAID = extraUnpaid;
  window._ASA_EXTRA_VOUCHERS = EXTRA_VOUCHERS;

  try {
    if (localStorage.getItem("asa_seed_trips_v5") !== "1") {
      const curTrips = JSON.parse(localStorage.getItem("asa_trips_v1") || "null");
      if (Array.isArray(curTrips) && curTrips.length > 0) {
        localStorage.setItem("asa_trips_v1", JSON.stringify(mergeByCode(curTrips, EXTRA_TRIPS)));
        localStorage.setItem("asa_seed_trips_v5", "1");
      }
    }

    if (localStorage.getItem("asa_seed_orders_v4") !== "1") {
      const curOrders = JSON.parse(localStorage.getItem("asa_orders_v1") || "null");
      if (Array.isArray(curOrders) && curOrders.length > 0) {
        localStorage.setItem("asa_orders_v1", JSON.stringify(mergeByCode(curOrders, EXTRA_ORDERS)));
        const curUnpaid = JSON.parse(localStorage.getItem("asa_unpaid_orders_v1") || "null");
        if (Array.isArray(curUnpaid)) {
          localStorage.setItem("asa_unpaid_orders_v1", JSON.stringify(mergeByCode(curUnpaid, extraUnpaid)));
        }
        localStorage.setItem("asa_seed_orders_v4", "1");
      }
    }

    if (localStorage.getItem("asa_seed_vouchers_v4") !== "1") {
      const curVouchers = JSON.parse(localStorage.getItem("asa_vouchers_v1") || "null");
      if (Array.isArray(curVouchers) && curVouchers.length > 0) {
        localStorage.setItem("asa_vouchers_v1", JSON.stringify(mergeByCode(curVouchers, EXTRA_VOUCHERS)));
        localStorage.setItem("asa_seed_vouchers_v4", "1");
      }
    }
  } catch (e) {}
})();
