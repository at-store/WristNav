# WristNav V0.4.0 · Nghiên cứu Redmi Watch 5 Active

## Thiết bị kiểm thử và kết luận

Người dùng xác nhận Redmi Watch 5 Active **M2351W1** đang chạy firmware **2.2.111** và vẫn ghép nối với iPhone qua Mi Fitness. Bản standalone WristNav V0.3.4.2 được build thành IPA, ký bằng AltStore Classic, và đã chuyển tiếp thông báo dẫn đường mô phỏng thành công sang đồng hồ. Kết quả này xác nhận kênh thông báo iOS trên thiết bị thật.

**Mã firmware dự kiến là `n65agl` Global.** XM Firmware Updater liệt kê chính xác Redmi Watch 5 Active, `n65agl`, Global và bản 2.2.111. Đây là đối chiếu danh mục bên thứ ba. Cần xác nhận mã trên mục Giới thiệu của chính đồng hồ hoặc thông tin thiết bị trong Mi Fitness nếu có hiển thị. Nếu chỉ thấy phiên bản và model thương mại, ghi mã là chưa xác minh. [Danh mục firmware 2.2.111](https://xmfirmwareupdater.com/wearables/redmi-watch-5-active/n65agl/2.2.111/)

**Quyết định:** tiếp tục dùng thông báo iOS làm kênh dẫn đường. Trong tài liệu đã tra cứu, chưa tìm thấy SDK, API nhận dữ liệu dẫn đường, hay cơ chế triển khai app bên thứ ba chính thức cho bản Global của **Watch 5 Active**. Kết quả BLE, mặt đồng hồ tùy chỉnh và giao diện preview trên iPhone đều có thể nghiên cứu độc lập.

## Phase 5 · GATT trên firmware gốc và đối chiếu giao thức

### Kết quả trên thiết bị thật

Ngày **18/12/2026**, người dùng cài và chạy thành công [IPA Release Phase 4.1 tại commit `40f9543`](https://github.com/hoangpixel/WristNav/actions/runs/50220225439) trên iPhone với **Redmi Watch 5 Active M2351W1, firmware 2.2.111**, ghép nối qua Mi Fitness. Watch Lab dùng CoreBluetooth thật, đã tắt mô phỏng. Tra cứu FDAB trả về đúng đồng hồ. Lúc **11:00:15**, GATT Discovery hoàn tất và trả **5 service, 13 characteristic**. Sau đó người dùng xác nhận đồng hồ vẫn nhận thông báo. Chưa kiểm tra riêng nút dừng hoặc đưa WristNav xuống nền khi discovery đang chạy. Cũng chưa đo trạng thái Mi Fitness trong lúc discovery. Ghi nhận giữ nguyên dạng UUID hiển thị trên Watch Lab, không gồm MAC, serial hay hậu tố tên thiết bị.

### Bảng đối chiếu metadata

Hai cột đầu là dữ liệu đã xác minh trên đúng mẫu và firmware. Cột cuối phân biệt định nghĩa tiêu chuẩn, đối chiếu từ nguồn khác và chức năng chưa xác định. Property mô tả thao tác được khai báo, chưa xác nhận quyền truy cập, loại dữ liệu hoặc hành vi.

| Service | Characteristic và property | Đối chiếu giao thức và độ chắc chắn |
| --- | --- | --- |
| `AA01` | `AA02` · Write, Write Without Response<br>`AA03` · Notify<br>`AA04` · Write Without Response, Notify | **Chưa xác định** chức năng của cả ba. Bảng Xiaomi BLE trong Gadgetbridge đã rà không gán cụm UUID này cho Watch 5 Active. Mẫu property cho phép đặt giả thuyết về các luồng trao đổi dữ liệu, chưa đủ để gán vai trò xác thực, OTA hoặc dẫn đường. [Gadgetbridge · XiaomiUuids][gb-uuids] |
| `FE95` | `0050` · Read<br>`005E` · Write Without Response, Notify<br>`005F` · Write Without Response, Notify | **Đã xác minh** danh nghĩa Xiaomi qua Bluetooth SIG. **Bằng chứng gián tiếp** cho `005E` và `005F`: mã Gadgetbridge lần lượt gán RX/TX cho Xiaomi BLE v2 dưới chú thích **Mi Band 9 Active**. Với Watch 5 Active, hướng logic và tương thích Protobuf vẫn **chưa xác định**. `0050` chưa có ánh xạ chức năng đáng tin cậy. Kết quả GATT này không thay đổi việc loại tín hiệu quảng bá FE95 không rõ nguồn ở Phase 2. [Bluetooth SIG · FE95][sig-fe95] · [Gadgetbridge · XiaomiUuids][gb-uuids] |
| `180D` | `2A37` · Notify<br>`2A38` · Read<br>`2A39` · Write | **Đã xác minh** ánh xạ theo chuẩn Heart Rate Service: Heart Rate Measurement, Body Sensor Location và Heart Rate Control Point. Watch Lab chỉ xác minh metadata. Không kiểm tra số đo, vị trí cảm biến hay tác dụng điều khiển, và không dùng nhóm này cho Phase 5.1. [Bluetooth SIG · Heart Rate Service][sig-hrs] · [Bluetooth SIG · Assigned Numbers][sig-hr-numbers] |
| `FDAB` | `0001` · Read<br>`0002` · Write Without Response, Notify<br>`0003` · Write Without Response, Notify | **Đã xác minh** danh nghĩa Xiaomi, tra cứu CoreBluetooth và service trên chiếc 2.2.111. ProbeWatch ghi cùng service GATT trên BR/EDR ở 2.2.110. Ý nghĩa từng characteristic, quyền và việc có chuyên chở Protobuf hay không vẫn **chưa xác định**. [Bluetooth SIG · FDAB][sig-fdab] · [ProbeWatch · SDP][probe-sdp] |
| `3802` | `4A02` · Read, Write, Notify | ProbeWatch thấy service vendor cùng UUID qua GATT trên BR/EDR ở 2.2.110. EasyFace #61 báo thêm cặp `3802`/`4A02` trên **Redmi Watch Move**, cùng các cụm FE95/FDAB. Đây là **bằng chứng gián tiếp** về mẫu UUID lặp lại. Chức năng `4A02` trên 5 Active, kể cả giả thuyết dùng để chuyển dữ liệu, vẫn **chưa xác định**. [ProbeWatch · SDP][probe-sdp] · [EasyFace #61][easyface-move] |

### Transport, phiên xác thực và giới hạn iOS

| Hướng | Bằng chứng và giới hạn | Quyết định Phase 5 |
| --- | --- | --- |
| Thông báo hệ thống iOS | Người dùng xác nhận trên M2351W1 2.2.111 trước đó và sau lần GATT Discovery. | **GO** · tiếp tục sử dụng NotificationTransport. |
| CoreBluetooth GATT metadata | Tra cứu FDAB lấy peripheral mà hệ thống đã biết, độc lập với việc thấy quảng bá BLE. CoreBluetooth hỗ trợ GATT trên LE và các thiết bị BR/EDR phù hợp. Lượt thử trên iPhone chưa phân biệt bearer. Apple cho biết hủy kết nối cục bộ có thể để ứng dụng khác tiếp tục dùng liên kết vật lý. Một thông báo đến sau discovery chỉ xác nhận đường thông báo còn hoạt động tại lần thử đó. [Apple · CoreBluetooth][apple-cb] · [Tra cứu peripheral][apple-retrieve] · [Hủy kết nối cục bộ][apple-cancel] | **GO có điều kiện** · chỉ chạy discovery lấy metadata theo thao tác có xác nhận, sau khi duyệt Phase 5.1. |
| Protobuf qua GATT | FE95 có mẫu UUID trùng cấu hình một model khác. FDAB và các service vendor có metadata, chưa có bằng chứng rằng WristNav có kênh được hỗ trợ để dùng Protobuf và vẫn giữ Mi Fitness hoạt động song song. | **NO-GO** · chưa thử đọc giá trị, xác thực, gửi dữ liệu hay đăng ký Notify. |
| Classic SPP / RFCOMM | PR #4118 chọn Classic cho đúng mẫu trên Android. SPP dùng service SDP `1101` để mở luồng RFCOMM. ProbeWatch đã trao đổi Protobuf trên Linux với đúng mẫu 2.2.111, trong điều kiện thử riêng mà dự án yêu cầu ngắt Bluetooth phía điện thoại. Bằng chứng Linux không xác nhận chạy song song với Mi Fitness. API GATT công khai của CoreBluetooth không mở luồng RFCOMM/SPP. External Accessory đòi phụ kiện và giao thức được nhà sản xuất hỗ trợ, chưa xác lập cho mẫu này. [Gadgetbridge PR #4118][gb-pr] · [ProbeWatch · phép đo][probe-tested] · [Điều kiện thử Linux][probe-setup] · [Apple · External Accessory][apple-ea] | **NO-GO trên iPhone** · không phát triển đường vòng. Redmi Note 9 Pro chỉ là phương án dự phòng và không nằm trong Phase 5.1. |

**Xác thực và mã hóa.** Trong triển khai công khai, ghép nối Bluetooth và xác thực phiên Xiaomi là hai lớp riêng. Tài liệu SPP v2 của ProbeWatch và mã Gadgetbridge mô tả xác thực dựa trên bí mật từ quá trình liên kết với Xiaomi, dẫn xuất khóa phiên qua HKDF-SHA256, kiểm chứng HMAC và dùng các chế độ AES tùy phần trao đổi. ProbeWatch đối chiếu dẫn xuất khóa bằng phân tích tĩnh đúng 2.2.111 và báo có phiên SPP hoạt động trên Linux. Chưa có dữ liệu chứng minh FE95, FDAB, AA01 hay 3802 trên iPhone dùng cùng cơ chế hoặc có thể tái sử dụng trạng thái của Mi Fitness. Phase 5 chỉ tham khảo kiến trúc giao thức, không truy cập thông tin xác thực. [ProbeWatch · Phiên Xiaomi][probe-session] · [Gadgetbridge · XiaomiAuthService][gb-auth]

**Đóng khung và phân mảnh.** Protobuf mô tả dữ liệu ở tầng thông điệp. SPP v2 đóng khung thông điệp trên luồng RFCOMM và có cơ chế xác nhận/phát lại ở tầng giao thức Xiaomi. Triển khai BLE v2 của Gadgetbridge cũng dùng khung Xiaomi nhưng chia lượt ghi theo kích thước tối đa của ATT/MTU; lớp BLE v1 dùng cơ chế ghép mảnh riêng. Biết định dạng Protobuf hay danh sách UUID chưa xác lập được cách đóng khung và ghép mảnh trên đường GATT của mẫu thử. [ProbeWatch · SPP v2][probe-protocol] · [Gadgetbridge · BLE v2][gb-ble-v2] · [Gadgetbridge · BLE v1][gb-ble-v1]

### Dẫn đường và giao diện trên firmware gốc

| Khả năng | Mức bằng chứng | Quyết định |
| --- | --- | --- |
| Chỉ dẫn từ iPhone qua thông báo | **Đã xác minh trên đúng mẫu và firmware.** Đây là đường phân phối WristNav đang dùng. Gadgetbridge cũng mô tả chỉ dẫn Xiaomi Protobuf dạng thông báo kèm biểu tượng ở cấp họ thiết bị. [Gadgetbridge · Navigation][gb-navigation] | **GO** cho thông báo iOS hiện tại. |
| Turn-by-turn có cấu trúc hoặc navigation card riêng | **Chưa xác định** trên firmware 2.2.111. Chưa có bản ghi thực thi nhận một bước dẫn đường hoặc mở một navigation card riêng trên M2351W1. Khả năng gửi thông báo kèm biểu tượng trên họ Xiaomi không xác minh một màn hình hay API điều hướng riêng cho model này. | **NO-GO** cho tích hợp native. |
| Mặt đồng hồ và UI tùy chỉnh | Xiaomi hỗ trợ mặt đồng hồ và cá nhân hóa ảnh qua Mi Fitness. ProbeWatch báo đã cài một mặt tự tạo trên đúng 2.2.111 trong thử nghiệm của họ. Đây là bằng chứng cấp tài nguyên giao diện, không xác minh API cập nhật chỉ dẫn hay chạy UI WristNav. [Xiaomi · FAQ đúng mẫu][xiaomi-faces] · [ProbeWatch · phép đo watchface][probe-watchface-test] | **NO-GO** cho đưa UI dẫn đường lên đồng hồ qua watchface. |
| Mini-app hoặc màn hình WristNav | ProbeWatch tìm thấy dấu vết framework ứng dụng động/QJS trong **ảnh firmware 2.2.111**, chưa xác định được cách cài được hỗ trợ và chưa ghi nhận chạy mini-app WristNav trên thiết bị. Gadgetbridge mô tả nhắn tin đến app Vela đã có sẵn nói chung. Tri Wahyu nghiên cứu firmware 2.2.110 và hệ điều hành thay thế; Byterialab cung cấp phân tích nền tảng/watchface đúng mẫu nhưng chưa xác lập cơ chế cài app được hỗ trợ trên 2.2.111. **Bằng chứng gián tiếp** cho framework, **giả thuyết** cho khả năng triển khai. [ProbeWatch · QJS][probe-qjs] · [Gadgetbridge · Watch App Messages][gb-watch-app] · [Tri Wahyu][tri] · [Byterialab][byteria] | **NO-GO** cho cài hoặc chạy mini-app. |
| Bản đồ động hoặc tuyến đơn giản | **Chưa xác định** giao diện nhận hình học tuyến hoặc bộ hiển thị bản đồ trên mẫu thử. Tài liệu 5 Active chỉ xác nhận vị trí từ Mi Fitness để ghi quỹ đạo tập luyện. Tài liệu bản đồ thể thao của Xiaomi Watch S5 41mm mô tả một model khác. [Xiaomi · GPS của 5 Active][xiaomi-gps] · [Xiaomi · Watch S5 41mm][xiaomi-s5] | **NO-GO** trên đồng hồ. Tiếp tục dùng preview trên iPhone. |

Gadgetbridge và ProbeWatch có liên hệ nguồn vì phần triển khai SPP của ProbeWatch tham khảo Gadgetbridge. Kết quả thiết bị Linux của ProbeWatch có giá trị đối chiếu; mô tả giao thức trong hai dự án không được tính là hai đặc tả độc lập. Kết quả mã nguồn, phân tích tĩnh và phép đo thiết bị có độ chắc chắn riêng. Các nguồn được dùng để đối chiếu, không nhập mã, schema hay phụ thuộc AGPL vào WristNav.

### Phase 5.1 đề xuất · Xác minh dọn kết nối trên iPhone

Tái sử dụng IPA `40f9543` và Watch Lab hiện có sau khi người dùng duyệt. Mục tiêu là xác minh hai nhánh kết thúc còn thiếu trên firmware 2.2.111 bằng thao tác metadata hiện đã được chấp thuận riêng trong UI.

1. Giữ đồng hồ ghép nối với Mi Fitness, tắt mock, xác nhận Mi Fitness đang kết nối và gửi một thông báo mô phỏng làm mốc. Sau đó dùng **Tra cứu FDAB** để chọn đúng đồng hồ và xác nhận **GATT Discovery**.
2. Thử tối đa hai lượt riêng. Lượt đầu bấm **Dừng** khi discovery còn chạy. Lượt sau chuyển WristNav xuống nền khi discovery còn chạy rồi mở lại. Giữ timeout 15 giây. Nếu discovery hoàn tất trước thao tác, ghi **chưa đo được nhánh hủy**, không dùng kết quả đó để tính đạt và không kéo dài phiên để tạo lỗi.
3. Sau mỗi lượt, ghi mốc thao tác, trạng thái cuối của Watch Lab, sự xuất hiện của yêu cầu ghép nối nếu có, trạng thái Mi Fitness và kết quả của một thông báo mô phỏng. Nếu có hộp thoại ghép nối, mất đồng bộ hoặc mất thông báo, dừng thử và lưu hiện tượng. Chỉ lưu thông tin tổng hợp và metadata.

**Điều kiện đạt:** mỗi thao tác thực sự xảy ra khi discovery còn chạy, Watch Lab thoát trạng thái đang chạy và không tự kết nối lại, Mi Fitness vẫn kết nối khi kiểm tra và đồng hồ nhận được thông báo sau mỗi ca. Kết quả phục vụ quyết định giữ chẩn đoán GATT lấy metadata. Thử nghiệm trao đổi dữ liệu ứng dụng chỉ đáng cân nhắc khi có giao diện do nhà sản xuất hỗ trợ, tài liệu về quyền truy cập/đồng tồn tại và phê duyệt riêng.

[gb-pr]: https://codeberg.org/Freeyourgadget/Gadgetbridge/pulls/4118
[gb-uuids]: https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiUuids.java
[gb-auth]: https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiAuthService.java
[gb-ble-v2]: https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiBleProtocolV2.java
[gb-ble-v1]: https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiCharacteristicV1.java
[gb-navigation]: https://gadgetbridge.org/basics/features/navigation/
[gb-watch-app]: https://gadgetbridge.org/internals/automations/intents/#watch-app-messages-api
[probe-sdp]: https://cperales.github.io/probewatch/device/#sdp-services
[probe-tested]: https://cperales.github.io/probewatch/commands-tested/#reads
[probe-setup]: https://cperales.github.io/probewatch/setup/#prerequisites
[probe-session]: https://cperales.github.io/probewatch/session/
[probe-protocol]: https://cperales.github.io/probewatch/protocol/
[probe-watchface-test]: https://cperales.github.io/probewatch/watchface-installers/#measured-install-22111-2026-11-29
[probe-qjs]: https://cperales.github.io/probewatch/watchface-installers/#dynamic-app-qjs-fw-22111
[easyface-move]: https://github.com/m0tral/EasyFace/issues/61
[sig-fe95]: https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Assigned_Numbers/out/en/Assigned_Numbers.pdf#page=133
[sig-fdab]: https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Assigned_Numbers/out/en/Assigned_Numbers.pdf?v=1728653222807#page=127
[sig-hrs]: https://www.bluetooth.com/specifications/specs/heart-rate-service-1-0/
[sig-hr-numbers]: https://www.bluetooth.com/wp-content/uploads/Files/Specification/Assigned_Numbers.pdf?v=1704165718337#page=97
[apple-cb]: https://developer.apple.com/documentation/corebluetooth
[apple-retrieve]: https://developer.apple.com/documentation/corebluetooth/cbcentralmanager/retrieveconnectedperipherals(withservices:)
[apple-cancel]: https://developer.apple.com/documentation/corebluetooth/cbcentralmanager/cancelperipheralconnection(_:)
[apple-ea]: https://developer.apple.com/documentation/externalaccessory/
[xiaomi-faces]: https://www.mi.com/my/support/faq/details/KA-483511/
[xiaomi-gps]: https://www.mi.com/global/support/faq/details/KA-484796/
[xiaomi-s5]: https://www.mi.com/global/support/faq/details/KA-741723/
[tri]: https://github.com/triwahyu45/RE_Redmi-Watch-5-Active
[byteria]: https://github.com/Byterialab/xiaomi-smart-watch-research

## Phase 4.1 · Tiến độ tuyến và vòng đời mô phỏng

Quan sát trên Expo Go: đường đã đi vẫn xanh vì MapCanvas nhận toàn bộ hình học mà chưa nhận tiến độ. Navigation Engine giờ xuất quãng đường đơn điệu đã khớp trên tuyến. Bản đồ dùng cùng hình học để nội suy điểm tách. Nền xám ổn định nằm dưới phần xanh còn lại để giữ thứ tự nét khi Apple Maps cập nhật polyline, kể cả đoạn tự giao. Khi tính lại tuyến thành công, tiến độ bắt đầu từ 0 trên hình học mới.

AppState trước đây gọi cùng lệnh tạm dừng cho GPS thật và mô phỏng. Timer bị dừng, nhưng lần trở lại không biết phiên nào bị dừng bởi hệ thống. Phase 4.1 giữ ý định tiếp tục riêng, ngừng timer và xóa chỉ dẫn đang chờ khi xuống nền. Khi trở lại, simulator dùng vị trí và tiến độ đang giữ trong bộ nhớ rồi lấy mẫu từng giây, không bù thời gian đã trôi qua. Tạm dừng hoặc kết thúc thủ công sẽ xóa ý định tự tiếp tục. Cơ chế GPS nền thực tế và Watch Lab vẫn dùng luồng hiện có. GPS nền thực tế chưa được xác minh đầy đủ ngoài thực địa.

Xem [các bước thử Phase 4.1 bằng Expo Go](../README.md#kiểm-thử-phase-41-bằng-expo-go). Phiên mô phỏng có thể tiếp tục sau khi tiến trình Expo Go bị suspend. Buộc đóng hoặc iOS kết thúc tiến trình sẽ mất trạng thái mô phỏng trong bộ nhớ.

### Kết quả kiểm thử thủ công trên iPhone

Người dùng xác nhận **8/8 hạng mục đạt** trên iPhone qua Expo Go với Phase 4.1 tại commit `109e5ad`.

| Hạng mục | Kết quả |
| --- | --- |
| Tiến độ tuyến xám/xanh | Đạt |
| Giao diện Sáng và Tối | Đạt |
| Khôi phục mô phỏng khi quay về từ nền | Đạt |
| Khôi phục mô phỏng sau khi khóa rồi mở màn hình | Đạt |
| Tạm dừng và kết thúc phiên | Đạt |
| BLE Scan mô phỏng | Đạt |
| FDAB Lookup mô phỏng | Đạt |
| GATT Discovery mô phỏng | Đạt |

Các mục Bluetooth trên Expo Go dùng dữ liệu mô phỏng. Kết quả CoreBluetooth trên bản standalone được ghi ở Phase 5. GPS nền ngoài thực địa vẫn cần xác minh riêng.

## Phase 4 · Kết quả iPhone thật và GATT Discovery

Ngày **18/12/2026**, người dùng cài thành công IPA Release tại commit `93ab274` từ [GitHub Actions #3](https://github.com/hoangpixel/WristNav/actions/runs/50212407871). Watch Lab chạy **CoreBluetooth thật**, tắt dữ liệu mô phỏng. Redmi Watch 5 Active **M2351W1**, firmware **2.2.111**, đang kết nối với Mi Fitness.

| Giờ iPhone | Thao tác | Kết quả người dùng báo cáo |
| --- | --- | --- |
| 10:12:39 | Tra cứu FDAB | Một mục đúng tên Redmi Watch 5 Active |
| 10:13:36 | Quét BLE | 8 quảng bá, chưa nhận diện được đồng hồ |
| 10:13:40 | Tra cứu FDAB lần 2 | Một mục đúng tên Redmi Watch 5 Active |

Hai lần tra cứu xác nhận iOS trả về một mục có tên phù hợp khi lọc FDAB trong điều kiện thử, dù đồng hồ không xuất hiện rõ trong lượt quét quảng bá. Chưa có phép đo xác nhận bearer của kết nối, quyền đọc giá trị, chức năng gửi dữ liệu hay khả năng dẫn đường native.

### Thao tác GATT Discovery

1. Giữ Mi Fitness đang kết nối, bật Watch Lab và chọn nguồn CoreBluetooth. Bấm **Tra cứu FDAB**. Nút **GATT Discovery** chỉ xuất hiện trên mục có tên phù hợp với mẫu Redmi Watch 5 Active trong lượt tra cứu. Người dùng cần tự đối chiếu tên với đồng hồ đang thử, đặc biệt nếu có nhiều đồng hồ cùng mẫu.
2. Bấm **GATT Discovery** ở đúng mục, đọc cảnh báo và xác nhận. Kết nối cục bộ có thể làm Mi Fitness gián đoạn tạm thời. Nếu iOS hỏi ghép nối, chọn Hủy và dừng thử nghiệm. WristNav không chủ động ghép nối hay kết nối lại.
3. Mã native dùng mã chọn nội bộ hết hạn sau 60 giây và chỉ dùng một lần, rồi đối chiếu lại với danh sách FDAB trước khi kết nối. Discovery có thời hạn 15 giây. Kết quả gồm Service UUID, Characteristic UUID và các property Read, Write, Write Without Response, Notify, Indicate nếu được công bố. Mã chỉ gọi khám phá dịch vụ và characteristic. Không đọc giá trị, ghi, đăng ký Notify hay gửi payload.
4. Kiểm tra **Dừng GATT Discovery**, sau đó thử một lượt mới rồi đưa app xuống nền. App hủy yêu cầu kết nối cục bộ khi hoàn tất, hết hạn, dừng hoặc xuống nền. Phép hủy của CoreBluetooth có thể giữ nguyên liên kết vật lý mà Mi Fitness vẫn dùng. [Apple · Hủy kết nối cục bộ](https://developer.apple.com/documentation/corebluetooth/cbcentralmanager/cancelperipheralconnection(_:))
5. Đối chiếu Mi Fitness và thử thông báo mô phỏng sau mỗi thử nghiệm. Chỉ ghi kết quả, UUID và property có được, tránh hậu tố định danh, MAC, serial và dữ liệu cá nhân. Cuộn tab Đồng hồ lên xuống với Watch Lab mở để kiểm tra nội dung luôn nằm bên dưới thanh trạng thái.

**Trạng thái:** IPA tại `93ab274` xác minh được tra cứu FDAB và quét BLE. IPA Phase 4.1 tại `40f9543` đã chạy GATT Discovery trên iPhone thật. Xem Phase 5 để biết kết quả và các ca hủy còn thiếu. Chưa có kết quả kiểm tra riêng cho bố cục khi cuộn Watch Lab trên iPhone.

## Phase 2 · Quan sát thực tế

| Kiểm tra trên iPhone | Kết quả người dùng báo cáo | Giới hạn diễn giải |
| --- | --- | --- |
| Cài đặt → Bluetooth | Hai mục cùng tên Redmi Watch 5 Active đều báo **Connected**. Hậu tố tên đã được lược bỏ. **Share System Notifications** đang bật. | iOS hiển thị trạng thái kết nối. Hai mục chưa xác lập profile, transport hay số endpoint GATT ứng dụng có thể truy cập. |
| nRF Connect trước khi tắt nguồn, khi đồng hồ đã tắt và sau khi bật lại | Không nhận diện được đồng hồ trong các lượt quét này. | Đây là kết quả quan sát quảng bá trên iPhone trong các lượt đã thử. Chưa thể kết luận về bảng dịch vụ GATT hoặc mọi trạng thái quảng bá. |
| Tín hiệu nghi ngờ `FE95` | Tín hiệu vẫn xuất hiện khi đồng hồ đã tắt. | Loại khỏi kết quả nhận diện đồng hồ mục tiêu. |

## Gadgetbridge, UUID và iOS

**Đúng mẫu:** PR #4118 bổ sung coordinator cho Redmi Watch 5 Active và hỗ trợ gói SPPv2 trên Android. Ở commit nguồn `c9750aef`, coordinator của **Watch 5 Active** chọn `BT_CLASSIC` và đánh dấu thử nghiệm. Lớp SPP dùng profile Serial Port và giao thức đóng gói Xiaomi; Protobuf là lớp mã hóa dữ liệu có cấu trúc phía trên. Danh sách hỗ trợ của Gadgetbridge vẫn yêu cầu thông tin xác thực Xiaomi. WristNav không truy cập thông tin đó. [PR #4118](https://codeberg.org/Freeyourgadget/Gadgetbridge/pulls/4118) · [Coordinator đúng mẫu](https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/devices/xiaomi/watches/RedmiWatch5ActiveCoordinator.java) · [Nguồn SPP](https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiSppSupport.java) · [Danh sách thiết bị](https://gadgetbridge.org/gadgets/wearables/xiaomi/)

| UUID | Bằng chứng cụ thể | Quyết định |
| --- | --- | --- |
| `1101` | `XiaomiUuids` định nghĩa UUID Serial Port mà lớp SPP dùng. ProbeWatch ghi nhận trong SDP/RFCOMM đúng mẫu trên **2.2.110**; các phép đọc Xiaomi Protobuf của dự án đó cũng có kết quả được ghi riêng trên **2.2.111** (Linux). [Mã UUID](https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiUuids.java) · [Bảng SDP](https://cperales.github.io/probewatch/device/#sdp-services) · [Kết quả theo firmware](https://cperales.github.io/probewatch/commands-tested/#reads) | UUID SDP của SPP Classic/RFCOMM. CoreBluetooth dùng GATT trên LE hoặc BR/EDR, nên không dùng bộ lọc GATT để mở kênh serial này. Chưa có bằng chứng mẫu này cung cấp giao thức External Accessory/MFi cho WristNav. |
| `FDAB` | Bluetooth SIG gán cho Xiaomi. ProbeWatch ghi nhận đây là dịch vụ **GATT qua BR/EDR** của M2351W1 trên **2.2.110**; danh sách UUID cache của Linux không đổi sau cập nhật **2.2.111**, nhưng nguồn nói rõ không đọc lại được đầy đủ SDP. Nguồn cũng báo có bảng ATT trên cả hai bearer ở 2.2.111. [Bluetooth SIG · FDAB][sig-fdab] · [ProbeWatch, Bluetooth identity và SDP](https://cperales.github.io/probewatch/device/#bluetooth-identity) · [Đo GATT 2.2.111](https://cperales.github.io/probewatch/commands-tested/#dlvp-gatt-probe) | Bộ lọc duy nhất cho thao tác **Tra cứu FDAB**. Phase 4 và Phase 5 đã xác nhận iOS trả mục khớp, chưa xác minh chức năng nhận chỉ dẫn. |
| `FE95` | Có trong tập UUID BLE dùng chung của Gadgetbridge. Thử nghiệm bật/tắt trên iPhone không liên hệ tín hiệu quan sát với đồng hồ mục tiêu. [Mã UUID](https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/app/src/main/java/nodomain/freeyourgadget/gadgetbridge/service/devices/xiaomi/XiaomiUuids.java) | Không dùng cho bước tra cứu đồng hồ. |

Apple cho phép `retrieveConnectedPeripherals(withServices:)` trả peripheral mà ứng dụng khác đang kết nối nếu hệ thống biết dịch vụ khớp. Điều này khác quét quảng bá. Tra cứu chỉ đọc danh sách hệ thống, độc lập với scan, có thể rỗng và không xác nhận loại bearer, model hay trạng thái ghép nối Mi Fitness. Hỗ trợ GATT qua BR/EDR trong CoreBluetooth không cung cấp socket RFCOMM/SPP công khai. External Accessory cần giao thức phụ kiện được hỗ trợ. [Apple · Tra cứu thiết bị](https://developer.apple.com/documentation/corebluetooth/cbcentralmanager/retrieveconnectedperipherals(withservices:)) · [Apple · GATT qua BR/EDR](https://developer.apple.com/videos/play/wwdc2019/901/?time=447) · [Apple · External Accessory](https://developer.apple.com/library/archive/qa/qa1657/_index.html)

**Giấy phép:** kho Gadgetbridge có GNU AGPL v3 và các tệp đã xem ghi AGPL v3 trở lên. Nếu cân nhắc tái sử dụng, cần đánh giá điều kiện copyleft và nghĩa vụ cung cấp mã nguồn tương ứng trước. Phase 2 chỉ tham chiếu tài liệu và hành vi của mã, không sao chép mã, schema Protobuf hoặc phụ thuộc từ Gadgetbridge. [LICENSE](https://codeberg.org/Freeyourgadget/Gadgetbridge/src/commit/c9750aef43fdc7889eeec1017a578788dc8f0963/LICENSE)

### Dẫn đường có cấu trúc, giao diện đồng hồ và bản đồ

- Gadgetbridge mô tả chỉ dẫn Xiaomi Protobuf dưới dạng **thông báo có biểu tượng**. Cờ tính năng trong coordinator dùng chung và API chuyển tin đến app Vela đã cài mô tả năng lực của hệ sinh thái. Chúng chưa chứng minh Watch 5 Active firmware 2.2.111 có nơi nhận dữ liệu điều hướng riêng hoặc chạy được màn hình chỉ đường của WristNav. [Gadgetbridge · Navigation](https://gadgetbridge.org/basics/features/navigation/) · [Gadgetbridge · Watch App Messages](https://gadgetbridge.org/internals/automations/intents/#watch-app-messages-api)
- Trên đúng mẫu, Xiaomi xác nhận thiết bị không có GPS phần cứng và Mi Fitness cung cấp vị trí để ghi quỹ đạo tập luyện. Điều đó chưa giải đáp đồng hồ có nhận tốc độ, ETA, đường đi động hoặc vẽ bản đồ từ app iOS khác hay không. Xiaomi có tài liệu về bản đồ và dẫn đường thể thao cho **Xiaomi Watch S5 41mm**, một mẫu khác. Đây không phải bằng chứng cho Redmi Watch 5 Active, Redmi Watch 5 hay 5 Lite. [Xiaomi · Redmi Watch 5 Active](https://www.mi.com/global/support/faq/details/KA-484796/) · [Xiaomi · Watch S5 41mm](https://www.mi.com/global/support/faq/details/KA-741723/)
- Bản gốc M2351W1 **2.2.111** hiện chỉ có xác nhận trên thiết bị của người dùng về chuyển tiếp thông báo. Chưa có kiểm thử trên thiết bị xác nhận một màn hình chỉ đường riêng, bản đồ động hoặc kênh nhận `WatchFrame`. Tiếp tục giữ phần preview trên iPhone.

## Bằng chứng và độ tin cậy

| Chủ đề | Bằng chứng và giới hạn |
| --- | --- |
| Hệ điều hành | Xiaomi ghi Xiaomi HyperOS cho sản phẩm. Byterialab báo cáo RT-Thread RTOS trong nghiên cứu đúng mẫu. Tên HyperOS là bằng chứng chính thức cấp sản phẩm. RT-Thread là kết quả phân tích cộng đồng, chưa xác minh lại trên 2.2.111. [Xiaomi UK](https://www.mi.com/uk/product/redmi-watch-5-active/specs/) · [Byterialab](https://github.com/Byterialab/xiaomi-smart-watch-research) |
| Phần cứng | Hai repo cộng đồng báo cáo SiFli SF32LB551, kiến trúc Arm Cortex-M33. Tài liệu SiFli xác nhận họ chip có hai lõi Cortex-M33 và mô tả cấu hình 240/48 MHz. Datasheet xác nhận kiến trúc của chip, chưa xác nhận trực tiếp linh kiện trong chiếc 2.2.111 đang thử. Tri Wahyu tham khảo Byterialab, vì vậy hai repo không được tính là hai phép xác minh phần cứng độc lập. [SiFli](https://www.sifli.com/en/node/2) · [Tri Wahyu](https://github.com/triwahyu45/RE_Redmi-Watch-5-Active) |
| Bluetooth | Xiaomi công bố Bluetooth 5.3/BLE ở cấp sản phẩm và ghép nối qua Mi Fitness. Tài liệu họ chip SiFli ghi BLE 5.2; hai thông số thuộc hai đối tượng khác nhau và chưa có đối chiếu radio của thiết bị thật. Lượt quét Phase 4 chưa nhận diện được quảng bá của đồng hồ. Tra cứu FDAB và metadata GATT đã được xác minh, còn bearer và quyền đọc giá trị vẫn chưa xác định. [Xiaomi India](https://www.mi.com/in/product/redmi-watch-5-active/specs/) · [Ghép nối Xiaomi](https://www.mi.com/ph/support/faq/details/KA-484658/) · [Apple CoreBluetooth](https://developer.apple.com/documentation/corebluetooth/cbcentralmanager/scanforperipherals(withservices:options:)) |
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
- **Tra cứu FDAB** tách riêng với quét quảng bá và GATT Discovery. Kết quả tra cứu gồm tên nếu có và mã chọn tạm thời, không ghi MAC hay serial. Chỉ GATT Discovery có xác nhận riêng mới yêu cầu kết nối cục bộ. Expo Go dùng nguồn mô phỏng. Không flash, downgrade hay thay đổi ghép nối.

## Kiểm thử

1. Trên Windows, chạy `npm.cmd ci`, `npm.cmd test`, rồi `npm.cmd start -- --clear`. Với Expo Go trên iPhone, mở **Đồng hồ → Watch Lab** để thử mô phỏng, danh sách có và thiếu RSSI/UUID, nút dừng, nhật ký và preview ở hai theme. Expo Go chỉ có chế độ mẫu.
2. Khi có bản standalone nghiên cứu được biên dịch và cài với module, mở mục Giới thiệu để đối chiếu tên/model/firmware, xem Mi Fitness vẫn kết nối và thử một thông báo từ WristNav trước khi quét. Sau đó bật Lab, ghi nhận điều kiện **Mi Fitness đang kết nối**, cấp quyền Bluetooth trên iPhone khi được hỏi và quét tối đa 8 giây. Nếu màn hình quyền chiếm hết lượt đầu, thử lại một lần sau khi cấp quyền.
3. Ghi kết quả theo firmware, số lượt, tên nếu iOS trả về, mức RSSI gần đúng và UUID dịch vụ được quảng bá. Tên/RSSI chỉ là dấu hiệu đối chiếu. Không thấy quảng bá vẫn là kết quả hợp lệ khi đồng hồ đang kết nối, vì lượt quét chỉ nhìn thấy quảng bá mà iOS nhận được. Không thay đổi ghép nối để tìm dấu hiệu.
4. Thử dừng thủ công, xuống nền giữa lượt, từ chối rồi cấp lại quyền trong Cài đặt iOS. Sau đó xác nhận Mi Fitness vẫn đồng bộ và chạy lại dẫn đường mô phỏng để kiểm tra thông báo. Xem kết quả thật đã ghi ở Phase 4 và kịch bản GATT Discovery cần thử tiếp.
5. Sau khi được duyệt IPA nghiên cứu, giữ nguyên ghép nối. Chạy **Tra cứu FDAB** với Mi Fitness đang kết nối, ghi số mục và trạng thái Bluetooth. Lặp phép tra cứu khi đồng hồ đã tắt và khi bật lại nếu người dùng đồng ý, không ghi hậu tố tên, MAC hoặc serial. So sánh kết quả với scan quảng bá ở từng trạng thái và xác nhận lại thông báo. Kết quả 0 mục là dữ liệu thực nghiệm hợp lệ.

**Quyết định IPA hiện tại:** Phase 5.1 có thể dùng lại IPA `40f9543` đã xác minh CoreBluetooth và GATT Discovery. NO-GO cho IPA với mục tiêu cung cấp dẫn đường native, vì chưa có đường truyền Protobuf được hỗ trợ trên iOS và chưa xác minh phần nhận/hiển thị trên đồng hồ.

### IPA nghiên cứu iOS

- Workflow chỉ chạy thủ công. Sau khi duyệt, chọn **Build unsigned iPhone IPA** và nhánh `research/redmi-watch-native`. Kiểm tra trước ít nhất **3 USD** compute còn trong gói, **200 MB** dung lượng artifact và ngân sách Actions chặn phát sinh chi phí. Runner macOS tiêu chuẩn có timeout 45 phút. [Chạy workflow theo nhánh](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) · [Hạn mức Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- Workflow xác nhận provider Expo có module WristNavBluetooth và kiểm tra quyền Bluetooth ngay trong `Info.plist` của Release. GPS nền vẫn phải có `location`, còn Watch Lab chỉ chạy ở tiền cảnh. Bản build là unsigned Release ARM64 cho iPhone thật, mang theo `main.jsbundle`, rồi được đóng gói dưới `Payload/WristNav.app`. Giải nén artifact trong một ngày để lấy `WristNav.ipa`.
- Dùng AltStore Classic **My Apps → +** để chọn IPA trong Tệp, với AltServer sẵn sàng. Bản nghiên cứu giữ bundle ID và iOS build number của bản ổn định. Nếu AltStore ký cùng định danh, cài bản nghiên cứu có thể cập nhật trực tiếp bản đang dùng. Giữ lại IPA V0.3.4.2 để có đường cài lại và giữ ghép nối Mi Fitness hiện tại. [AltStore Classic trên Windows](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows)
- Mở WristNav khi Metro đã tắt. Xác nhận bản standalone có dòng **Nguồn: CoreBluetooth trên iPhone** trong **Đồng hồ → Watch Lab**. Bấm **Kiểm tra trạng thái**, cấp quyền Bluetooth khi iOS hỏi, rồi thử **Tra cứu FDAB** và **Quét BLE** riêng. Ghi số kết quả và trạng thái mỗi lượt. Kết quả 0 từ tra cứu là hợp lệ. Sau đó tắt Lab, thử gửi thông báo mô phỏng với iPhone khóa màn hình và kiểm tra một phiên GPS nền đã cấp quyền **Luôn luôn**.

## Điều kiện trước khi làm ứng dụng đồng hồ

1. Xác minh ID model/region và firmware trên thiết bị thử nghiệm.
2. Có xác nhận từ Xiaomi về đường cài ứng dụng được hỗ trợ cho mẫu và firmware này, hoặc một giao diện chính thức cho dữ liệu động và hiển thị. Quảng bá BLE và tùy chỉnh ảnh nền không đáp ứng điều kiện này.
3. Có đặc tả quyền, giới hạn payload/tần suất, cách đồng tồn tại với Mi Fitness và bài kiểm thử thực tế lặp lại được. Xác nhận ứng dụng duy trì thông báo đã hoạt động trước khi cân nhắc tích hợp.

Nếu Xiaomi không cung cấp đường triển khai, ưu tiên cải thiện thông báo dẫn đường trên Redmi và giữ Watch Lab để thử giao diện trên iPhone. Với nhu cầu bản đồ native, đánh giá mẫu đồng hồ khác có SDK và cơ chế phân phối ứng dụng công khai phù hợp iPhone.
