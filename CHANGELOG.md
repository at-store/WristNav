# Lịch sử thay đổi

## 0.2.1

- Sửa tìm kiếm ngoài Việt Nam bằng filter Geoapify và kiểm tra country_code ở client. Fallback iOS bổ sung reverse geocode xác minh mã VN.
- Bổ sung autocomplete từ 3 ký tự, debounce 400 ms, hủy request và loại bỏ phản hồi cũ. Dùng tên/địa chỉ thực từ API thay cho chuỗi truy vấn.
- Sửa vòng đời map khi đổi tab. V0.2 dùng display:none, trùng lỗi Fabric tái sử dụng map khiến annotation bị bỏ qua khi native view chưa sẵn sàng. Bản đồ được giữ mounted và marker được thêm sau onMapReady. Cần kiểm chứng bản sửa trên iPhone. [Issue thư viện](https://github.com/react-native-maps/react-native-maps/issues/6053)
- Camera V0.2 chỉ đợi layout và fit hình học với padding cố định, bỏ qua tọa độ yêu cầu. V0.2.1 đợi map sẵn sàng, fit thêm điểm đi/đến và thêm điều khiển xem lại.
- Bổ sung ghim đỏ có tên/địa chỉ, key ổn định và ưu tiên hiển thị trên Apple Maps.
- Thêm xác nhận điểm đến xa hơn 50 km, cảnh báo endpoint lệch trên 150 m và test cho dữ liệu tìm kiếm, trạng thái tuyến và camera.

## 0.2.0

- Thêm Apple Maps, GPS tiền cảnh và ba tab **Bản đồ**, **Kiểm tra đồng hồ**, **Cài đặt**.
- Tìm địa chỉ tiếng Việt bằng geocoding của iOS hoặc nhấn giữ bản đồ để chọn điểm đến.
- Tính tuyến xe máy bằng Valhalla, giải mã polyline6, hiển thị quãng đường, thời gian dự kiến và các bước chỉ đường bằng tiếng Việt.
- Gửi thử một bước lộ trình qua thông báo cục bộ. Màn hình kiểm tra và dịch vụ thông báo V0.1 tiếp tục dùng cùng cơ chế.
- Thêm cấu hình endpoint, giới hạn yêu cầu, xử lý timeout/hủy và kiểm thử parser/provider.

## 0.1.0

- Thêm màn hình thử thông báo cục bộ, cấp quyền, năm mẫu dẫn đường và bài thử trễ 10 giây khi khóa iPhone.
- Kiểm chứng ngày **17/12/2026** với Redmi Watch 5 Active **M2351W1**, Xiaomi HyperOS **V2.2.111** và iPhone chạy Expo Go. Đồng hồ nhận thông báo cả khi iPhone khóa màn hình, rung, tự sáng và hiển thị tiếng Việt chính xác. Ký tự `↱` có thể lỗi font. [Commit được kiểm chứng](https://github.com/hoangpixel/WristNav/commit/f536a05357f6a1b0c79fcda8917ceb85a5e6bb35)
