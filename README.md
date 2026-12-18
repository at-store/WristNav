# WristNav v0.3.4.2

## Nhánh nghiên cứu WristNav V0.4.0

Từ tab **Đồng hồ**, bật **Watch Lab** để xem giao diện dẫn đường mẫu và thử chẩn đoán BLE. Lab mặc định tắt. Expo Go chỉ dùng dữ liệu mô phỏng. Quét thật cần bản standalone có module CoreBluetooth, iPhone cấp quyền và lệnh quét do người dùng bấm. Luồng thông báo đang hoạt động vẫn dùng iOS và Mi Fitness. Xem [kết quả đối chiếu firmware 2.2.111 và kịch bản kiểm thử](docs/REDMI_WATCH_RESEARCH.md).

Phase 2 thêm **Tra cứu FDAB**, tách riêng với quét quảng bá. Công cụ chỉ hỏi iOS về thiết bị đang kết nối có dịch vụ GATT khớp. Xem tài liệu nghiên cứu để hiểu vì sao lượt tra cứu có thể rỗng và vì sao kết quả khớp chưa chứng minh hỗ trợ dẫn đường native. IPA nghiên cứu chờ phê duyệt.

Phase 4 ghi nhận **Tra cứu FDAB** đã trả đúng tên Redmi Watch 5 Active hai lần trên iPhone thật, khi Mi Fitness kết nối. Watch Lab bổ sung **GATT Discovery** theo lựa chọn và xác nhận của người dùng, chỉ liệt kê metadata. Bản chứa thay đổi này chưa build IPA. Xem [kịch bản thử và cách dừng discovery](docs/REDMI_WATCH_RESEARCH.md#thao-tác-gatt-discovery).

### Kiểm thử Phase 4.1 bằng Expo Go

1. Chạy `npm.cmd ci` và `npm.cmd start -- --clear` trên Windows, rồi quét QR bằng iPhone. Tính tuyến có vài khúc cua, bật **Mô phỏng GPS**, chọn 36 km/h và bắt đầu dẫn đường.
2. Kiểm tra đoạn đã đi thành xám và phần còn lại xanh trong hai theme. Thử một tuyến có vòng xuyến hoặc tự giao nhau, rồi bật các chế độ mô phỏng GPS nhiễu và lệch tuyến để xem ranh giới không lùi và tuyến mới bắt đầu ở 0.
3. Khi đang mô phỏng, đưa Expo Go xuống nền vài giây rồi quay lại. Phiên phải tự tiếp tục với bước di chuyển bình thường, không nhảy vị trí hay dồn thông báo. Lặp lại vài lần. Sau **Tạm dừng** hoặc **Kết thúc**, quay lại ứng dụng và xác nhận phiên không tự chạy. Phiên mô phỏng giữ trong bộ nhớ khi iOS suspend, nên cần khởi tạo lại nếu iOS kết thúc tiến trình hoặc bạn buộc đóng Expo Go.
4. Kiểm tra hồi quy Watch Lab bằng dữ liệu mô phỏng trên Expo Go. Quét BLE, FDAB và GATT thật cần bản standalone. GPS nền thực tế chưa được xác minh đầy đủ ngoài thực địa.

Tuyến được chọn trên Apple Maps hiển thị màu xanh với nét 8 pt và viền theo theme. Tuyến thay thế hiện màu xám với nét 5 pt ở phần đường riêng. Các đoạn đường chung chỉ tô xanh theo tuyến đã chọn. Chạm phần đường riêng hoặc chọn trong danh sách để đổi tuyến. Khi dẫn đường, bản đồ chỉ hiển thị tuyến đang dùng.

Để kiểm tra trên iPhone, tính tuyến có hai hoặc ba phương án chung một đoạn đường. Chạm luân phiên trên bản đồ và danh sách, đổi giữa Sáng và Tối, rồi bắt đầu dẫn đường và thử mô phỏng lệch tuyến. Kiểm tra đường xanh liền mạch, tuyến đang chọn khớp với danh sách và tuyến tính lại xuất hiện khi hoàn tất.

Từ V0.3.4.1, WristNav giữ phiên dẫn đường, GPS hoặc mô phỏng, ETA và thông báo khi chuyển giữa **Bản đồ**, **Đồng hồ** và **Cài đặt**, kể cả lúc đổi giao diện. Phiên GPS thật ở tiền cảnh cần bấm **Tiếp tục** nếu Expo Go xuống nền. Từ Phase 4.1, phiên mô phỏng đang chạy tự tiếp tục khi trở lại ứng dụng. Bản iOS độc lập tiếp tục dẫn đường GPS thật trong nền nếu phiên đã bật GPS nền và được cấp quyền **Luôn luôn**.

Để kiểm tra hotfix, bắt đầu một tuyến, ghi lại thời gian còn lại, rồi mở **Cài đặt** và đổi lần lượt **Sáng**, **Tối**, **Hệ thống**. Chuyển qua **Đồng hồ** và trở lại **Bản đồ**. Xác nhận tuyến đã chọn vẫn còn, tiến độ tiếp tục cập nhật và chỉ dẫn không gửi lại từ đầu. Thử cả GPS thật và mô phỏng. Lặp lại sau khi bấm **Tạm dừng** để xác nhận cần thao tác **Tiếp tục**. Sau đó đưa Expo Go xuống nền và kiểm tra hành vi tạm dừng.

Màn hình **Cài đặt** hiển thị `0.3.4.2`. Metadata iOS dùng phiên bản `0.3.4` và build `7`. [Định dạng phiên bản iOS](https://developer.apple.com/documentation/bundleresources/information-property-list/cfbundleshortversionstring)

Trên bản đồ, vòng xanh đánh dấu vị trí GPS. Mũi tên chỉ xuất hiện khi mẫu GPS còn mới, đủ chính xác và cho thấy người dùng đang di chuyển với hướng hợp lệ. Khi đứng yên, marker là chấm xanh. Nếu vị trí cuối vẫn còn khi tín hiệu yếu, marker mờ đi. Ghim đỏ mở tên và địa chỉ khi chạm. Ghim cam đánh dấu điểm trung gian.

Bảng dẫn đường giữ quãng đường, thời gian còn lại dự kiến và tốc độ ngay cả ở mức thu gọn. Có giờ đến dự kiến khi engine có dự báo đáng tin cậy. Khi tạm dừng, bảng ghi rõ quãng đường và thời gian là số liệu lúc tạm dừng. Tốc độ để trống bằng dấu gạch ngang cho đến khi có mẫu GPS mới sau khi tiếp tục. GPS đứng yên hiển thị `0 km/h`.

V0.3.3 và V0.3.4 đã được người dùng kiểm thử trên iPhone. Với hotfix, chạm ghim đỏ để mở callout, xoay và thu phóng bản đồ, kéo bảng ở cả ba mức, rồi kiểm tra nút định vị và attribution. Thử GPS đứng yên, GPS đang di chuyển, mô phỏng 12/36/60 km/h, tín hiệu nhiễu hoặc mất tín hiệu và tạm dừng/tiếp tục. Kiểm tra lại trên bản IPA đã ký sau khi có bản build đầu tiên.

WristNav mở ở chế độ **Tối** khi cài mới. Trong **Cài đặt → Giao diện**, chọn **Tối**, **Sáng** hoặc **Hệ thống**. Lựa chọn lưu trên iPhone và áp dụng ngay trong phiên dẫn đường.

Kéo tay nắm bảng lộ trình để thu gọn, mở ở mức trung bình hoặc mở rộng. Có thể bấm tay nắm hoặc dùng thao tác tăng/giảm của VoiceOver. Chạm tuyến trên bản đồ hoặc thẻ tuyến để chọn. Nút **Bắt đầu dẫn đường** nằm ở chân bảng. Xem bước, xem lại tuyến, điểm trung gian và tính lại nằm trong **Tùy chọn tuyến**. Bản độc lập cho chọn tiền cảnh hoặc GPS nền khi bắt đầu. Tab **Đồng hồ** có xem trước chỉ dẫn và nhật ký mở rộng.

Kiểm thử trên iPhone với cả **Tối** và **Sáng**. Đổi theme khi đang dẫn đường và kiểm tra tiến độ vẫn tiếp tục. Thử bàn phím, Dynamic Type lớn, Reduce Motion, ba mức bảng và vị trí nhãn Apple Maps/OpenStreetMap trên màn hình nhỏ. Khi dẫn đường, kiểm tra thông tin rẽ và nút tạm dừng/kết thúc. Trong tab **Đồng hồ**, chạy lại bài thử gửi sau 10 giây.

V0.3.2 bổ sung cấu hình bản iOS độc lập và dẫn đường nền từ v0.3.1. Người dùng đã thử v0.3.0.1 tại commit `94b9911` trên iPhone với Redmi Watch 5 Active M2351W1, Xiaomi HyperOS V2.2.111. Bản độc lập mới cần kiểm thử riêng sau khi ký bằng AltStore.

## Tạo IPA miễn phí bằng GitHub Actions

1. Mở **Billing & licensing** trên GitHub. Kiểm tra còn ít nhất **3 USD hạn mức compute đã bao gồm** và **200 MB dung lượng artifact đã bao gồm**. Với repo riêng tư, kiểm tra ngân sách Actions chặn mọi khoản vượt hạn mức. Chỉ chạy khi đủ hai loại hạn mức và đã chặn phí phát sinh. Runner chuẩn `macos-26` có timeout 45 phút, tương đương khoảng 2,79 USD hạn mức compute theo giá hiện tại. Workflow dựa vào xác nhận của người chạy vì token của repository không đọc được số dư tài khoản. [Hạn mức Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [Ngân sách GitHub](https://docs.github.com/en/billing/how-tos/set-up-budgets)
2. Khi file workflow đã được đưa vào nhánh mặc định qua review, mở **Actions → Build unsigned iPhone IPA → Run workflow**. Chọn nhánh chứa bản cần build, bật xác nhận ngân sách và nhập hạn mức compute còn lại. GitHub yêu cầu workflow có trên nhánh mặc định để nhận `workflow_dispatch`. [Chạy workflow thủ công](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
3. Mở run thành công, tải artifact **WristNav-unsigned-ipa** và giải nén để lấy `WristNav.ipa`. Artifact giữ một ngày. Workflow dùng Node 24, Xcode từ 26.4, CocoaPods và build Release cho `iphoneos`. Nó kiểm tra executable ARM64, bundle ID, cấu hình GPS nền và `main.jsbundle` trước khi đóng gói IPA chưa ký. Nếu build lỗi, xem bước lỗi trong run. Nếu hết hạn mức, đợi chu kỳ mới hoặc dọn artifact. [Yêu cầu Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/) · [Runner macOS 26](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md)

## Cài bằng AltStore Classic trên Windows

1. Cài iTunes và iCloud từ Apple, rồi cài AltServer theo hướng dẫn Windows. Cắm iPhone qua USB, bấm Trust trên iPhone, bật đồng bộ Wi‑Fi trong iTunes nếu muốn gia hạn không dây, rồi dùng **AltServer → Install AltStore**. Dùng Apple ID miễn phí trên máy của bạn. Nếu iOS yêu cầu, tin cậy Apple ID trong **Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị**, bật **Developer Mode** trong **Quyền riêng tư & Bảo mật**, rồi xác nhận sau khi khởi động lại. [Cài AltStore Classic trên Windows](https://faq.altstore.io/altstore-classic/how-to-install-altstore-windows)
2. Chép `WristNav.ipa` vào ứng dụng **Tệp** trên iPhone. Trong AltStore Classic, mở **My Apps → +**, chọn IPA và chờ AltServer ký rồi cài. Giữ kết nối USB hoặc để iPhone và Windows cùng mạng Wi‑Fi với AltServer trong lúc cài. Khi mở được WristNav, tắt Metro và thử tính tuyến qua kết nối Internet của iPhone. Bản Release mang theo JavaScript. Valhalla và Geoapify cần Internet khi gọi dịch vụ. [AltServer](https://faq.altstore.io/altstore-classic/altserver)
3. Trong **Bản đồ**, cấp **Khi dùng ứng dụng**, tính tuyến rồi chọn **Bắt đầu với GPS nền**. Khi iOS hỏi, cấp **Luôn luôn**. Nếu chỉ thấy tùy chọn Khi dùng, kiểm tra **Cài đặt iOS → WristNav → Vị trí**. Chọn **Bắt đầu dẫn đường** để chạy tiền cảnh. Expo Go hỗ trợ chế độ tiền cảnh. Khi vuốt buộc đóng ứng dụng, iOS dừng GPS nền. Mở lại WristNav để kiểm tra và tiếp tục phiên đã lưu. [Expo Location SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/location/)
4. Mở **Đồng hồ**, cấp quyền thông báo cho WristNav và thử gửi ngay. Bật chia sẻ thông báo hệ thống trong cài đặt Bluetooth của đồng hồ và bật thông báo trong Mi Fitness theo hướng dẫn bên dưới. Khóa iPhone trong phiên GPS nền và kiểm tra chỉ dẫn trên đồng hồ. Mở lại ứng dụng để đối chiếu tiến độ. Thử tạm dừng, kết thúc và tới đích để xác nhận GPS ngừng chạy. Nhật ký iOS chỉ xác nhận yêu cầu gửi trên điện thoại.
5. Trước khi hết **7 ngày**, kết nối iPhone với AltServer và bấm **My Apps → Refresh All**. Nếu chữ ký hết hạn, thử gia hạn hoặc cài lại qua AltServer bằng cùng Apple ID. [Thời hạn và gia hạn AltStore](https://faq.altstore.io/altstore-classic/your-altstore)

Trong **Cài đặt → Geoapify**, nhập key gói miễn phí hoặc xóa key để quay về tìm địa chỉ iOS. Bản độc lập lưu key trong Keychain của iPhone. Workflow tắt tải `.env` và kiểm tra biến key trước khi build. Tài khoản Apple dùng cục bộ với AltServer.

**Tình trạng xác minh.** Kiểm thử mã bao gồm khôi phục checkpoint, sắp xếp lô GPS theo timestamp, chống gửi trùng, từ chối hoặc thu hồi quyền và kết thúc giữa lúc tính lại tuyến. Cấu hình Expo có bundle ID đúng, `UIBackgroundModes` chứa `location` và entitlement rỗng. Cấu hình dùng thông báo cục bộ, không thêm entitlement APNs. Chưa chạy build native vì workflow mới chỉ nằm trên nhánh PR và hạn mức chưa được xác nhận. Chưa có IPA hay kết quả thử AltStore, quyền Always, GPS nền và nhận thông báo sau khi ký trên iPhone thật. Nếu quyền Luôn luôn không khả dụng sau khi ký, dùng chế độ tiền cảnh trong lúc chẩn đoán. [Apple về GPS nền](https://developer.apple.com/documentation/corelocation/handling-location-updates-in-the-background) · [Apple Personal Team](https://developer.apple.com/help/account/basics/about-your-developer-account/)

## Chọn tuyến và chế độ thông báo

Sau khi tính đường, các tuyến hợp lệ do Valhalla trả về xuất hiện trên bản đồ và trong danh sách có quãng đường, thời gian dự kiến. Chạm đường màu xám hoặc chọn mục trong danh sách để đổi sang tuyến đó. Đường màu xanh là tuyến được dùng khi bấm **Bắt đầu dẫn đường**, kể cả trong chế độ mô phỏng. Valhalla có thể trả từ một đến ba tuyến cho một chuyến đi giữa hai điểm. [Tài liệu Valhalla về tuyến thay thế](https://valhalla.github.io/valhalla/api/route/api-reference/#directions-options)

Để đi qua một địa điểm, chọn điểm đến trước, bấm **Chọn điểm trung gian**, rồi nhấn giữ vị trí trên bản đồ. Bấm **Tính lộ trình** để tính một tuyến qua ba điểm. Khi cần tính lại, WristNav giữ điểm trung gian nếu phiên dẫn đường chưa ghi nhận đã đi qua.

Trong **Cài đặt**, chọn **Ít**, **Tiêu chuẩn** hoặc **Chi tiết**. Mức Tiêu chuẩn giãn cách 6 giây khi còn đủ thời gian trước ngã rẽ. Thông báo khẩn có thể đến sớm hơn tùy tốc độ và khoảng cách. Hai ngã rẽ đủ gần có thể nằm trong một thông báo, với khoảng cách giữa chúng tính dọc tuyến. Các chỉ dẫn chờ được kiểm tra lại theo GPS, tuyến và thao tác hiện tại trước khi gửi tới iOS.

Để kiểm tra trên iPhone và Redmi Watch 5 Active, chọn một tuyến thay thế rồi chạy mô phỏng ở 12, 36 và 60 km/h. Chọn một tuyến có hai ngã rẽ gần nhau để xem nội dung gộp, rồi thử lệch tuyến hoặc kết thúc trong lúc có thông báo chờ. Kiểm tra lại cả hình học đang hiển thị trên Apple Maps, nội dung xuất hiện trên đồng hồ và nhật ký yêu cầu iOS. Màn hình Cài đặt hiển thị bản V0.3.0.1. Metadata iOS dùng phiên bản `0.3.0` và build `1`. [Định dạng phiên bản iOS](https://developer.apple.com/help/glossary/version-number/)

V0.3.0 dẫn đường khi iPhone đang mở WristNav ở tab Bản đồ. Engine chiếu GPS lên từng đoạn tuyến để tính tiến độ, khoảng cách đến thao tác và ETA. Khi GPS cũ, sai số lớn hoặc chưa đủ tin cậy, ứng dụng ẩn chỉ dẫn và chờ GPS. Khi lệch tuyến đủ lâu, WristNav yêu cầu Valhalla tính lại với profile xe máy. Điểm khởi hành cho lần tính lại là GPS hiện tại và điểm đích giữ theo lựa chọn ban đầu. Cooldown tối thiểu 15 giây, có thể tăng bằng `EXPO_PUBLIC_REROUTE_COOLDOWN_MS`. Khi máy chủ giới hạn hoặc lỗi, ứng dụng chờ theo thời gian máy chủ yêu cầu và tăng thời gian giữa các lần thử.

### Kiểm thử V0.3.0 trên Windows và iPhone

1. Chạy `npm.cmd ci` rồi `npm.cmd start -- --clear`. Mở URL Expo Go trên iPhone, cấp quyền thông báo trong tab Kiểm tra đồng hồ và thử gửi ngay trước khi thử dẫn đường.
2. Tính tuyến như V0.2.1. Bấm **Bắt đầu dẫn đường**. Xem tốc độ, hướng GPS, chỉ dẫn và thời gian đến. Kéo bản đồ để tắt theo vị trí. Bấm **Vị trí của tôi** để tiếp tục theo vị trí. Kiểm tra tạm dừng, tiếp tục và kết thúc.
3. Để thử tại nhà, bật **Mô phỏng GPS** trong Cài đặt rồi quay lại tuyến đã tính. Chọn tốc độ và bấm bắt đầu. Chế độ mô phỏng dùng tuyến đã chọn, bỏ qua GPS thật trong phiên mô phỏng và tính lại tuyến bằng provider cục bộ. Đổi chế độ sang lệch tuyến, GPS nhiễu hoặc mất GPS trong Cài đặt, rồi quay lại Bản đồ và bấm **Tiếp tục**. Chọn lại **Dọc tuyến** sau khi thử lệch tuyến. Thông báo mô phỏng có tiền tố **MÔ PHỎNG**.
4. Kiểm tra nhật ký cho sự kiện bắt đầu, tới gần ngã rẽ, tính lại và tới đích. Trạng thái trong nhật ký xác nhận kết quả từ iOS. Quan sát riêng Redmi Watch 5 Active để xác nhận chuyển tiếp. Thử khóa máy rồi mở lại, dùng **Tiếp tục** để khôi phục dẫn đường. Có thể bật **Giữ màn hình sáng** trong Cài đặt.

Expo Go hỗ trợ dẫn đường tiền cảnh và giữ phiên khi chuyển tab trong WristNav. Phiên GPS thật tạm dừng khi Expo Go xuống nền. Mô phỏng tiếp tục khi trở lại tiền cảnh theo hành vi Phase 4.1. Ước tính tiến độ và phân biệt đường song song cần được thử ngoài đường trên thiết bị thật. [Tài liệu Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/)

### Phiên GPS nền trên iOS

Tác vụ vị trí ở cấp module cấp nguồn tọa độ duy nhất trong phiên nền. Giao diện theo dõi tiến độ từ cùng phiên. Checkpoint cục bộ chứa tuyến, tiến độ, điểm trung gian chưa qua, phiên bản tuyến, trạng thái tính lại và khóa thông báo đã xử lý. Sau khi khôi phục, engine chờ GPS đáng tin cậy trước khi tiếp tục. Ứng dụng không lưu lịch sử GPS. Khi tạm dừng, đến đích hoặc kết thúc, subscription nền được dừng.

V0.2.1 bổ sung gợi ý Geoapify sau 3 ký tự với debounce 400 ms, tối đa 6 kết quả trong Việt Nam. Tên và địa chỉ hiển thị lấy từ kết quả API. Bấm chọn một kết quả để xác nhận điểm đến. Nút Tìm cũng hiển thị danh sách. Bật **Cho phép ưu tiên tìm gần tôi** nếu bạn đồng ý gửi GPS hiện tại tới Geoapify để xếp hạng kết quả.

Đăng ký tài khoản miễn phí tại [Geoapify](https://myprojects.geoapify.com/), tạo project và lấy key trong API keys. Sao chép `.env.example` thành `.env.local`, điền `EXPO_PUBLIC_GEOAPIFY_API_KEY`, rồi chạy `npm.cmd start -- --clear`. `EXPO_PUBLIC` là cấu hình công khai trong bundle. Giữ file chứa key trong gitignore, theo dõi Usage & statistics và cấu hình restrictions phù hợp trong dashboard. Gói miễn phí có hạn mức 3.000 credits/ngày, mỗi yêu cầu autocomplete dùng 1 credit. [Hướng dẫn Geoapify](https://www.geoapify.com/get-started-with-maps-api/)

Khi thiếu key, nút Tìm dùng geocoding iOS rồi reverse geocode từng kết quả để xác minh mã quốc gia VN. Bạn cũng có thể nhấn giữ bản đồ để chọn tọa độ. Điểm ghim thủ công hiển thị tọa độ để người dùng kiểm tra. Điểm đến cách GPS hơn 50 km cần xác nhận trước mỗi lần tính tuyến. Độ lệch điểm đầu/cuối tuyến trên 150 m được cảnh báo trên màn hình.

Các nút **Vị trí của tôi**, **Xem điểm đến** và **Xem toàn tuyến** giúp điều chỉnh camera. Toàn tuyến bao gồm hình học Valhalla cùng hai tọa độ đã yêu cầu. Quyền và các bài thử thông báo nằm trong tab Kiểm tra đồng hồ.

Kiểm thử thực tế còn cần chạy trên iPhone với key riêng cho các truy vấn `đại học sài gòn`, `dai hoc sai gon`, `đại học sài gòn an dương vương`, `273 An Dương Vương, Phường Chợ Quán, TP.HCM`, `Chợ Bến Thành`, `Landmark 81`. Kiểm tra địa chỉ cơ sở chính Đại học Sài Gòn là 273 An Dương Vương, Phường Chợ Quán, TP.HCM. Môi trường triển khai chưa có Geoapify key và iPhone để xác minh chất lượng các kết quả này.

Các test tự động dùng dữ liệu kiểm thử để kiểm tra debounce, request cũ, lọc quốc gia, tọa độ, xác nhận khoảng cách, đổi/xóa điểm đến và route, camera và độ lệch endpoint. Kiểm thử native cần xác nhận ghim đỏ ngay sau khi chọn, callout tên/địa chỉ, ghim còn hiển thị sau cập nhật GPS, kéo/zoom, tính tuyến và chuyển tab.

WristNav lập lộ trình xe máy trên iPhone và gửi thử từng bước dưới dạng thông báo cục bộ để iOS có thể chuyển tiếp qua Bluetooth sang Redmi Watch 5 Active. Giao diện dùng tiếng Việt và tự chuyển sáng/tối theo iOS.

Dự án dùng Expo SDK 58, React Native và TypeScript. Trên iPhone, `react-native-maps` hiển thị Apple Maps mặc định trong Expo Go. Quyền vị trí và thông báo thuộc về **Expo Go**. V0.2 dùng Valhalla để tính tuyến và chỉ theo dõi GPS khi ứng dụng ở tiền cảnh và tab Bản đồ đang mở. [React Native Maps trong Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/)

## Chạy trên Windows bằng VS Code

1. Cài Node.js 24 LTS (từ 24.3), Git và VS Code. Cài hoặc cập nhật [Expo Go từ App Store](https://apps.apple.com/vn/app/expo-go/id982107779) trên iPhone để có bản hỗ trợ SDK 58.
2. Mở thư mục repository trong VS Code. Trong terminal PowerShell, chạy các lệnh bên dưới. Dùng `npm.cmd` và `npx.cmd` để chạy trên Windows kể cả khi PowerShell chặn script `.ps1`.

   ```powershell
   npm.cmd ci
   npx.cmd expo login
   npm.cmd start
   ```

3. Dùng cùng một tài khoản Expo miễn phí trên terminal và Expo Go. Kết nối iPhone và máy Windows vào cùng mạng Wi‑Fi rồi dùng Camera trên iPhone quét mã QR hiện trong terminal. Nếu mạng chặn kết nối giữa hai thiết bị, dừng Metro bằng Ctrl+C rồi chạy `npm.cmd start -- --tunnel`. [Yêu cầu đăng nhập của Expo Go trên iOS](https://expo.dev/changelog/expo-go-57-login)

## Lập lộ trình trên iPhone

1. Mở **Bản đồ**, bấm **Cho phép vị trí** và chọn **Cho phép khi dùng ứng dụng**. Đợi GPS cập nhật. Nút hình vòng tròn đưa bản đồ về vị trí iPhone. Nếu đã từ chối quyền hoặc đã tắt Dịch vụ định vị, mở Cài đặt iOS và kiểm tra lại.
2. Nhập địa chỉ tiếng Việt, thêm quận hoặc thành phố để phân biệt, rồi bấm **Tìm** và chọn kết quả. Nếu địa chỉ không tìm được, nhấn giữ trên bản đồ để đặt điểm đến trực tiếp. Tìm địa chỉ dùng geocoding của iOS, chỉ chạy khi bấm **Tìm** hoặc gửi từ bàn phím. [Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/)
3. Bấm **Tính lộ trình** để lấy tuyến từ vị trí iPhone lúc đó. Kiểm tra đường đi, quãng đường và thời gian dự kiến bên dưới bản đồ. Để đổi điểm đến, chọn kết quả khác hoặc ghim vị trí khác. Dùng **Tính lại tuyến** để lấy lại lộ trình từ GPS hiện tại.
4. Mở danh sách bước và bấm **Gửi thử bước này**. Ví dụ, thông báo hiện `RẼ PHẢI - 200 m` rồi đến tên đường trên dòng tiếp theo. Khoảng cách đến thao tác được tính từ bước trước đó. Nhật ký chung nằm trong **Kiểm tra đồng hồ**.

V0.2 chưa theo dõi GPS nền, chưa tự gửi thông báo khi đến ngã rẽ và chưa tự tính lại lộ trình khi lệch tuyến.

## Valhalla và máy chủ thử nghiệm

- Ứng dụng gửi `costing: motorcycle` với `exclude_highways: true`, `use_highways: 0` và `use_trails: 0`. Cả hai đầu tuyến lọc điểm bám đường để loại lớp `motorway`. Nếu Valhalla không tính được tuyến xe máy, ứng dụng hiển thị lỗi. Dữ liệu bản đồ có thể thiếu hoặc cũ, nên tuyến và thời gian ước tính không đảm bảo phản ánh đầy đủ hạn chế xe máy hoặc giao thông. Hãy tuân thủ biển báo và điều kiện thực tế. [Valhalla Route API](https://valhalla.github.io/valhalla/api/route/api-reference/)
- Máy chủ mặc định `https://valhalla1.openstreetmap.de/route` của FOSSGIS dành cho thử nghiệm cá nhân. Mỗi lần bấm tính tuyến gửi một yêu cầu chứa tọa độ điểm đi và điểm đến. Ứng dụng giãn cách yêu cầu ít nhất hai giây, chờ theo `Retry-After` khi bị giới hạn và không tự gửi lại. Dùng endpoint riêng cho bản phân phối hoặc tải lớn. [Chính sách máy chủ demo Valhalla](https://valhalla.github.io/valhalla/#demo-server)
- Để đổi máy chủ, sao chép `.env.example` thành `.env.local`, bỏ dấu chú thích ở dòng `EXPO_PUBLIC_VALHALLA_ROUTE_URL`, thay bằng URL HTTPS đầy đủ tới `/route` và khởi động lại Metro. Giá trị `EXPO_PUBLIC_*` xuất hiện trong bundle, vì vậy hãy dùng URL không chứa thông tin xác thực.

## Thử trên iPhone và Redmi Watch 5 Active

1. Ghép đôi đồng hồ bằng Mi Fitness. Trong Mi Fitness, bật **Thông báo ứng dụng** và cho phép Expo Go nếu có mục chọn từng ứng dụng.
2. Trong **Cài đặt > Bluetooth** trên iPhone, bấm **ⓘ** cạnh đồng hồ và bật **Chia sẻ thông báo hệ thống**. Tắt chế độ Không làm phiền trên đồng hồ, và tạm tắt chế độ Tập trung trên iPhone trong lúc thử.
3. Mở tab **Kiểm tra đồng hồ**, bấm **Xin quyền** rồi chọn **Cho phép**. Nếu trước đó đã từ chối, bấm **Mở Cài đặt**. Trong **Cài đặt > Thông báo > Expo Go**, kiểm tra các mục Màn hình khóa, Trung tâm thông báo và Biểu ngữ. Xiaomi hướng dẫn đặt **Hiển thị bản xem trước** thành **Luôn luôn** trong lúc kiểm tra. [Hướng dẫn thông báo cho Redmi Watch 5 Active của Xiaomi](https://www.mi.com/global/support/faq/details/KA-484864/)
4. Khi WristNav đang mở, bấm lần lượt **Rẽ trái**, **Rẽ phải**, **Đi thẳng**, **Quay đầu** và **Đã đến điểm đến**. Đối chiếu nội dung từng thông báo trên iPhone.
5. Bấm **Gửi sau 10 giây** rồi khóa iPhone ngay. Sau khoảng 10 giây, kiểm tra thông báo trên màn hình khóa iPhone và mở danh sách thông báo của đồng hồ để đối chiếu nội dung. Nếu chỉ iPhone hiển thị, ghi lại kết quả đó. Có thể thử một thông báo thông thường từ ứng dụng khác đã bật trong Mi Fitness để kiểm tra đường chuyển tiếp.

**Cách đọc nhật ký.** Mỗi mục thành công ghi thời điểm iOS chấp nhận yêu cầu và mã thông báo. Với bài thử trễ, iOS giữ lịch gửi khi iPhone khóa màn hình. Hãy quan sát riêng iPhone và đồng hồ để xác nhận thông báo thực sự xuất hiện. Nhật ký giữ 30 mục gần nhất trong phiên và được đặt lại khi khởi động lại dự án. [Tài liệu thông báo cục bộ của Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/)

**Kết quả V0.1 trên thiết bị thật, ngày 17/12/2026.** Redmi Watch 5 Active M2351W1, Xiaomi HyperOS V2.2.111 và iPhone chạy Expo Go đã nhận thông báo cục bộ cả khi iPhone khóa màn hình. Đồng hồ rung, tự sáng màn hình và hiển thị tiếng Việt chính xác. Ký tự mũi tên `↱` có thể bị lỗi font. Gửi thử bước lộ trình V0.2 dùng chữ và dấu câu thông thường. [Commit V0.1](https://github.com/hoangpixel/WristNav/commit/f536a05357f6a1b0c79fcda8917ceb85a5e6bb35)

## Kiểm tra mã nguồn

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run check:deps
npx.cmd expo-doctor
npm.cmd run bundle:ios
```

`bundle:ios` kiểm tra bước đóng gói JavaScript cho iOS bằng Metro trên Windows. Bài thử hiển thị và chuyển tiếp thông báo cần iPhone và Redmi Watch 5 Active thật.

## Cấu trúc

| Đường dẫn | Vai trò |
| --- | --- |
| `index.ts`, `app.json` | Điểm vào và cấu hình Expo |
| `src/App.tsx`, `src/screens/`, `src/ui/` | Điều hướng, màn hình, bản đồ, bảng lộ trình và màu sắc |
| `src/data/scenarios.ts` | Nội dung các bài thử |
| `src/hooks/` | GPS tiền cảnh, tìm địa chỉ, lộ trình và nhật ký thông báo |
| `src/services/location.ts`, `src/services/geocoding.ts` | Quyền, GPS và tìm địa chỉ iOS |
| `src/services/routing/`, `src/types/route.ts` | Provider Valhalla, parser polyline6 và kiểu dữ liệu lộ trình |
| `src/services/notifications.ts` | Gọi API quyền và thông báo cục bộ của Expo |
| `tests/` | Kiểm thử parser, nội dung gửi và các lỗi của provider |
