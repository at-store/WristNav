# Lịch sử thay đổi

## 0.4.0 · Nghiên cứu

- Phase 4.1 hiển thị vệt xám sau điểm tiến độ và tuyến xanh phía trước, dùng quãng đường đã khớp của Navigation Engine cho mô phỏng, GPS thật và GPS nền.
- Dừng timer mô phỏng trong nền và tự tiếp tục phiên đang chạy khi trở lại iOS, giữ vị trí cũ và tránh phát lại thông báo. Phiên người dùng đã tạm dừng hoặc kết thúc vẫn giữ trạng thái.

- Phase 4 ghi kết quả thực tế của IPA tại `93ab274` trên iPhone với Redmi Watch 5 Active firmware 2.2.111. Tra cứu FDAB trả đúng tên hai lần, quét BLE không nhận diện được đồng hồ.
- Bổ sung GATT Discovery có xác nhận riêng, giới hạn vào lựa chọn từ lần tra cứu FDAB gần nhất và chỉ thu metadata dịch vụ/characteristic. Hủy kết nối cục bộ khi hoàn tất, hết hạn, dừng hoặc xuống nền.
- Đặt vùng cuộn tab Đồng hồ dưới safe area trên cùng để nội dung không cuộn vào vùng thanh trạng thái.

- Phase 2 ghi lại kết quả nRF Connect trên M2351W1 firmware 2.2.111, đối chiếu Gadgetbridge PR #4118, UUID GATT và giới hạn Classic SPP trên iOS.
- Thêm tra cứu đọc danh sách GATT hệ thống theo FDAB khi người dùng bấm nút. Giữ riêng kết quả quét BLE và mô phỏng Expo Go.

- Thêm Watch Lab tắt mặc định, preview dẫn đường trên iPhone và chẩn đoán BLE bằng CoreBluetooth ở bản standalone. Expo Go hỗ trợ mô phỏng.
- Ghi nhận kết quả standalone V0.3.4.2 trên Redmi Watch 5 Active firmware 2.2.111. Đối chiếu các nghiên cứu cộng đồng và điều kiện để triển khai native.
- Giữ kênh thông báo iOS. Module nghiên cứu chỉ quan sát quảng bá BLE và dừng quét khi rời phiên.

## 0.3.4.2

- Sửa thứ tự hiển thị polyline trên Apple Maps khi đổi tuyến hoặc theme. Tuyến đang chọn có nét xanh 8 pt và viền tương phản, tuyến thay thế có nét xám 5 pt ở phần đường riêng.
- Cắt đoạn dùng chung khỏi nét xám ở lớp bản đồ. Tuyến gốc vẫn được dùng để dẫn đường và tính lại. Chọn trên bản đồ đồng bộ với danh sách.
- Tăng iOS build number lên 7.

## 0.3.4.1

- Giữ phiên dẫn đường và hàng đợi thông báo khi chuyển tab hoặc đổi giao diện. Camera và tìm kiếm chỉ hoạt động khi tab Bản đồ hiển thị.
- Tách trạng thái ứng dụng khỏi trạng thái tab. Expo Go vẫn tạm dừng khi xuống nền. Phiên GPS nền trên iOS độc lập vẫn dùng tác vụ riêng đã được cấp quyền vị trí.
- Phiên đã tạm dừng cần người dùng bấm Tiếp tục. Tăng iOS build number lên 6.

## 0.3.4

- Làm nổi bật vị trí GPS, hiện mũi tên khi có đủ tốc độ và hướng đáng tin cậy. Đổi ghim điểm đến sang màu đỏ với callout tên và địa chỉ, dùng ghim cam cho điểm trung gian.
- Thu gọn bảng dẫn đường, tăng cỡ số quãng đường, thời gian dự kiến và tốc độ. Hiển thị giờ đến dự kiến khi có dữ liệu tin cậy.
- Giữ quãng đường và thời gian cuối trong engine khi tạm dừng. Chờ mẫu GPS mới khi tiếp tục và hiển thị rõ khi thiếu dữ liệu.
- Tăng iOS build number lên 5. Kiểm tra cấu hình unsigned Release IPA và giữ quy trình cài AltStore Classic trên Windows.

## 0.3.3

- Làm mới bản đồ, tìm kiếm, chọn tuyến và dẫn đường. Thêm bảng lộ trình kéo ba mức và icon Lucide.
- Thêm chế độ Tối mặc định, Sáng và Hệ thống. Lưu lựa chọn bằng AsyncStorage và áp dụng ngay trên các màn hình.
- Thiết kế lại tab Đồng hồ và Cài đặt. Thêm xem trước chỉ dẫn, nhật ký mở rộng, điều khiển giao diện và chẩn đoán.
- Sửa cú pháp Bash của lệnh xcodebuild trong workflow IPA thủ công.

## 0.3.2

- Cấu hình ứng dụng iOS độc lập với bundle ID `com.hoangpixel.wristnav`, biểu tượng và màn hình khởi động.
- Thêm workflow GitHub Actions chạy thủ công để kiểm tra và đóng gói IPA Release chưa ký. Bổ sung hướng dẫn hạn mức miễn phí, AltStore Classic và gia hạn chữ ký.
- Nhập và lưu Geoapify key trên iPhone bằng SecureStore.

## 0.3.1

- Thêm phiên GPS nền tùy chọn trên iOS độc lập, kiểm tra quyền Luôn luôn, dùng một nguồn vị trí và checkpoint cục bộ.
- Dùng lại engine tính tuyến xe máy và Notification Manager khi xử lý mẫu nền. Dừng vị trí khi tạm dừng, tới đích hoặc kết thúc.
- Ghi nhận v0.3.0.1 tại commit `94b9911` đã được người dùng thử thành công trên iPhone và Redmi Watch 5 Active M2351W1.

## 0.3.0.1

- Hiển thị tuyến chính và tối đa hai tuyến thay thế của Valhalla. Chọn tuyến trên bản đồ hoặc danh sách trước khi dẫn đường và mô phỏng.
- Thêm điểm trung gian tùy chọn. Khi tính lại, bỏ điểm trung gian nếu phiên đã đi qua.
- Giãn cách các thông báo tự động, ưu tiên ngã rẽ sắp tới và kiểm tra GPS, phiên bản tuyến, thao tác ngay trước khi gửi.
- Gộp chỉ dẫn cho hai ngã rẽ gần nhau theo khoảng cách dọc tuyến. Thêm ba mức thông báo Ít, Tiêu chuẩn và Chi tiết.

## 0.3.0

- Dẫn đường tiền cảnh với map matching theo đoạn tuyến, tiến độ, thao tác sắp tới, tốc độ và ETA.
- Tự tính lại tuyến xe máy sau nhiều mẫu lệch tuyến, có cooldown, backoff và loại phản hồi cũ.
- Thông báo tự động khi bắt đầu, tới gần ngã rẽ, tính lại tuyến và đến đích. Kết quả yêu cầu iOS xuất hiện trong nhật ký đồng hồ.
- Thêm mô phỏng GPS theo tuyến, tốc độ, lệch tuyến, nhiễu và mất GPS. Reroute mô phỏng dùng provider cục bộ.
- Ghi nhận V0.2.1 tại commit `e71a0d5` đã được người dùng kiểm thử thành công trên iPhone thật.
- Ghi tài liệu kiến trúc và quy trình development build Windows cho V0.3.1.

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
