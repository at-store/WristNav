# WristNav V0.4.0 · Nghiên cứu Redmi Watch 5 Active

## Thiết bị kiểm thử và kết luận

Người dùng xác nhận Redmi Watch 5 Active đang chạy firmware **2.2.111** và vẫn ghép nối với iPhone qua Mi Fitness. Bản standalone WristNav V0.3.4.2 được build thành IPA, ký bằng AltStore Classic, và đã chuyển tiếp thông báo dẫn đường mô phỏng thành công sang đồng hồ. Kết quả này xác nhận kênh thông báo iOS trên thiết bị thật.

**Mã firmware dự kiến là `n65agl` Global.** XM Firmware Updater liệt kê chính xác Redmi Watch 5 Active, `n65agl`, Global và bản 2.2.111. Đây là đối chiếu danh mục bên thứ ba. Cần xác nhận mã trên mục Giới thiệu của chính đồng hồ hoặc thông tin thiết bị trong Mi Fitness nếu có hiển thị. Nếu chỉ thấy phiên bản và model thương mại, ghi mã là chưa xác minh. [Danh mục firmware 2.2.111](https://xmfirmwareupdater.com/wearables/redmi-watch-5-active/n65agl/2.2.111/)

**Quyết định:** tiếp tục dùng thông báo iOS làm kênh dẫn đường. Trong tài liệu đã tra cứu, chưa tìm thấy SDK, API nhận dữ liệu dẫn đường, hay cơ chế triển khai app bên thứ ba chính thức cho bản Global của **Watch 5 Active**. Kết quả BLE, mặt đồng hồ tùy chỉnh và giao diện preview trên iPhone đều có thể nghiên cứu độc lập.

## Bằng chứng và độ tin cậy

| Chủ đề | Bằng chứng và giới hạn |
| --- | --- |
| Hệ điều hành | Xiaomi ghi Xiaomi HyperOS cho sản phẩm. Byterialab báo cáo RT-Thread RTOS trong nghiên cứu đúng mẫu. Tên HyperOS là bằng chứng chính thức cấp sản phẩm. RT-Thread là kết quả phân tích cộng đồng, chưa xác minh lại trên 2.2.111. [Xiaomi UK](https://www.mi.com/uk/product/redmi-watch-5-active/specs/) · [Byterialab](https://github.com/Byterialab/xiaomi-smart-watch-research) |
| Phần cứng | Hai repo cộng đồng báo cáo SiFli SF32LB551, kiến trúc Arm Cortex-M33. Tài liệu SiFli xác nhận họ chip có hai lõi Cortex-M33 và mô tả cấu hình 240/48 MHz. Datasheet xác nhận kiến trúc của chip, chưa xác nhận trực tiếp linh kiện trong chiếc 2.2.111 đang thử. Tri Wahyu tham khảo Byterialab, vì vậy hai repo không được tính là hai phép xác minh phần cứng độc lập. [SiFli](https://www.sifli.com/en/node/2) · [Tri Wahyu](https://github.com/triwahyu45/RE_Redmi-Watch-5-Active) |
| Bluetooth | Xiaomi công bố Bluetooth 5.3/BLE ở cấp sản phẩm và ghép nối qua Mi Fitness. Tài liệu họ chip SiFli ghi BLE 5.2; hai thông số thuộc hai đối tượng khác nhau và chưa có đối chiếu radio của thiết bị thật. CoreBluetooth có thể quan sát quảng bá mà iOS trả về. Khả năng thấy quảng bá khi đang ghép nối, UUID cụ thể và quyền truy cập dịch vụ vẫn chưa kiểm thử. Báo cáo BLE/SPP của cộng đồng không xác lập giao thức công khai cho app iOS. [Xiaomi India](https://www.mi.com/in/product/redmi-watch-5-active/specs/) · [Ghép nối Xiaomi](https://www.mi.com/ph/support/faq/details/KA-484658/) · [Apple CoreBluetooth](https://developer.apple.com/documentation/corebluetooth/cbcentralmanager/scanforperipherals(withservices:options:)) |
| Mặt đồng hồ | FAQ Xiaomi theo đúng mẫu mô tả mặt từ danh mục Mi Fitness và tùy chỉnh ảnh nền theo mẫu. SDK SiFli và các báo cáo định dạng binary của cộng đồng không xác lập quyền chạy ứng dụng hoặc nạp watchface tùy ý trên firmware gốc. [FAQ Xiaomi Malaysia, mục Watch Face Related](https://www.mi.com/my/support/faq/details/KA-483511/) |
| App, dữ liệu động, dẫn đường | Chưa có bằng chứng về app bên thứ ba hoặc kênh được hãng hỗ trợ để iPhone gửi tốc độ, ETA, chỉ dẫn có cấu trúc hoặc hình học bản đồ tới firmware gốc. Màn hình báo tin nhắn đã được người dùng kiểm chứng. Giao diện riêng và bản đồ vẽ bởi WristNav trên đồng hồ vẫn là giả thuyết. |

Đường dẫn FAQ Việt Nam do người dùng cung cấp không truy xuất được trong lần tra cứu. Bản FAQ Malaysia và các trang thông số Xiaomi cùng mẫu được dùng cho phần đối chiếu chính thức. XM Firmware Updater hữu ích để đối chiếu mã và phiên bản gói, còn trạng thái cài thực tế do người dùng xác nhận. [FAQ Việt Nam](https://www.mi.com/vn/support/faq/details/KA-487308/)

### Mức tương thích với 2.2.111

- **Tri Wahyu** ghi nhận `n65agl` và firmware gốc **2.2.110**. Tín hiệu về họ thiết bị và kiến trúc có giá trị định hướng. Dữ liệu giao thức, cấu trúc tài nguyên và kết quả dựa trên hệ điều hành thay thế không được suy rộng sang firmware gốc 2.2.111. [Repo Tri Wahyu](https://github.com/triwahyu45/RE_Redmi-Watch-5-Active)
- **Byterialab** cung cấp phân tích kỹ thuật theo đúng mẫu và có mô tả phương pháp, hữu ích để đánh giá kiến trúc. Repo và bài viết đã xem không xác lập kết quả trên **2.2.111**. Phương pháp dựa vào lỗ hổng nằm ngoài phạm vi WristNav. [Repo Byterialab](https://github.com/Byterialab/xiaomi-smart-watch-research) · [Bài nghiên cứu](https://blog.byterialab.com/reversing-the-xiaomi-redmi-watch-through-crafted-watchfaces/)
- **Danh mục 2.2.111** ghi cải thiện xử lý lỗi khi chuyển mặt đồng hồ. Đây là lý do bổ sung để không giả định hành vi chuyển tài nguyên vẫn giống 2.2.110. Ghi chú phát hành không đủ để kết luận đã sửa một lỗ hổng hoặc giữ nguyên giao thức. Không tải hay áp dụng firmware trong thử nghiệm này. [Ghi chú 2.2.111](https://xmfirmwareupdater.com/wearables/redmi-watch-5-active/n65agl/2.2.111/)

## Kiến trúc và phạm vi của Watch Lab

- `WatchTransport` chuẩn hóa giao nhận. `NotificationTransport` gọi bộ lập lịch iOS hiện có và trả ID yêu cầu, với cùng nội dung, độ trễ và logic chuyển tiếp. `BluetoothTransport` trả `unsupported` khi được yêu cầu gửi dữ liệu. `MockWatchTransport` trả kết quả mô phỏng. `WatchCapabilities` phân biệt xác nhận thiết bị, tài liệu hãng, giả thuyết và trường hợp chưa có đường triển khai công khai.
- `WatchFrame` chứa hướng, khoảng cách tới ngã rẽ, tên đường, tốc độ km/h, quãng đường còn lại, ETA epoch ms, trạng thái GPS, trạng thái tính lại và hình học theo từng leg. Hàm tạo hình học preview lấy tối đa 48 điểm mỗi leg và giữ hai đầu. Dữ liệu dẫn đường gốc không bị sửa hay gửi tới Bluetooth. Preview hiện dùng tuyến mẫu, vẽ bằng SVG trong app iPhone.
- Watch Lab tắt mặc định. Module Expo nội bộ chỉ có mặt trong bản iOS được biên dịch với module. Người dùng chủ động yêu cầu đọc trạng thái hoặc quét. CoreBluetooth quét ở tiền cảnh tối đa 8 giây theo UI, có giới hạn cứng 10 giây trong native, dừng khi rời Lab hoặc ứng dụng xuống nền. Kết quả tối đa 50 mục mỗi lượt, tên, RSSI và UUID quảng bá được giữ trong bộ nhớ của phiên. Danh sách dùng ID nội bộ mỗi lượt. Nhật ký chỉ ghi thao tác, trạng thái và số lượng, không đưa tên/UUID thiết bị vào log và không xuất dữ liệu ra ngoài. [Expo local modules](https://docs.expo.dev/modules/get-started/) · [Mô tả quyền Bluetooth iOS](https://developer.apple.com/documentation/bundleresources/information-property-list/nsbluetoothalwaysusagedescription)
- Mã hiện tại chỉ đọc metadata quảng bá BLE. Chưa có kết nối, duyệt GATT, đọc characteristic, ghi thiết bị hay truy cập tài khoản. Nếu cần GATT trong nghiên cứu sau, cần người dùng xác nhận riêng và xác định trước đặc tả chính thức, mục đích và các thao tác đọc được phép. Không flash, downgrade, sửa firmware/bootloader, khai thác hay vô hiệu hóa bảo vệ, nạp mặt thử nghiệm hoặc tháo ghép nối Mi Fitness.

## Kiểm thử

1. Trên Windows, chạy `npm.cmd ci`, `npm.cmd test`, rồi `npm.cmd start -- --clear`. Với Expo Go trên iPhone, mở **Đồng hồ → Watch Lab** để thử mô phỏng, danh sách có và thiếu RSSI/UUID, nút dừng, nhật ký và preview ở hai theme. Expo Go chỉ có chế độ mẫu.
2. Khi có bản standalone nghiên cứu được biên dịch và cài với module, mở mục Giới thiệu để đối chiếu tên/model/firmware, xem Mi Fitness vẫn kết nối và thử một thông báo từ WristNav trước khi quét. Sau đó bật Lab, ghi nhận điều kiện **Mi Fitness đang kết nối**, cấp quyền Bluetooth trên iPhone khi được hỏi và quét tối đa 8 giây. Nếu màn hình quyền chiếm hết lượt đầu, thử lại một lần sau khi cấp quyền.
3. Ghi kết quả theo firmware, số lượt, tên nếu iOS trả về, mức RSSI gần đúng và UUID dịch vụ được quảng bá. Tên/RSSI chỉ là dấu hiệu đối chiếu. Không thấy quảng bá vẫn là kết quả hợp lệ khi đồng hồ đang kết nối, vì lượt quét chỉ nhìn thấy quảng bá mà iOS nhận được. Không thay đổi ghép nối để tìm dấu hiệu.
4. Thử dừng thủ công, xuống nền giữa lượt, từ chối rồi cấp lại quyền trong Cài đặt iOS. Sau đó xác nhận Mi Fitness vẫn đồng bộ và chạy lại dẫn đường mô phỏng để kiểm tra thông báo. Đợt này chưa xác minh native module, quyền hay phát hiện quảng bá bằng iPhone thật.

## Điều kiện trước khi làm ứng dụng đồng hồ

1. Xác minh ID model/region và firmware trên thiết bị thử nghiệm.
2. Có xác nhận từ Xiaomi về đường cài ứng dụng được hỗ trợ cho mẫu và firmware này, hoặc một giao diện chính thức cho dữ liệu động và hiển thị. Quảng bá BLE và tùy chỉnh ảnh nền không đáp ứng điều kiện này.
3. Có đặc tả quyền, giới hạn payload/tần suất, cách đồng tồn tại với Mi Fitness và bài kiểm thử thực tế lặp lại được. Xác nhận ứng dụng duy trì thông báo đã hoạt động trước khi cân nhắc tích hợp.

Nếu Xiaomi không cung cấp đường triển khai, ưu tiên cải thiện thông báo dẫn đường trên Redmi và giữ Watch Lab để thử giao diện trên iPhone. Với nhu cầu bản đồ native, đánh giá mẫu đồng hồ khác có SDK và cơ chế phân phối ứng dụng công khai phù hợp iPhone.
