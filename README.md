# WristNav v0.3.0.1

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

Expo Go hỗ trợ dẫn đường tiền cảnh cho V0.3.0. Phiên sẽ tạm dừng khi rời tab Bản đồ hoặc đưa ứng dụng ra nền. Ước tính tiến độ và phân biệt đường song song cần được thử ngoài đường trên thiết bị thật. [Tài liệu Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/)

### Chuẩn bị V0.3.1 trên iOS

`createNavigation` nhận mẫu vị trí, provider định tuyến và callback thông báo độc lập với React và Expo. Tầng V0.3.1 có thể tái sử dụng engine qua một task `TaskManager.defineTask` đăng ký ở cấp module, cấp quyền Always sau quyền foreground, cấu hình `isIosBackgroundLocationEnabled` và cấp dữ liệu `startLocationUpdatesAsync` vào cùng engine. Cần lưu một checkpoint phiên có phiên bản gồm tuyến, đích, tiến độ đã xác nhận và các khóa thông báo đã dùng. Cần ghi checkpoint theo từng chuyển trạng thái, khôi phục một phiên cho mỗi task và dọn checkpoint cùng subscription bằng `stopLocationUpdatesAsync` khi kết thúc. V0.3.0 hiện giữ phiên trong bộ nhớ và chưa đăng ký task, lưu checkpoint hay xin quyền nền.

Sau khi hoàn thành task và có quyền ký, có thể dùng PowerShell trên Windows để tạo development build qua EAS. Cài `expo-dev-client` và `expo-task-manager` bằng `npx.cmd expo install`, cấu hình development profile trong EAS, đăng ký iPhone rồi chạy `npx.cmd eas-cli build --platform ios --profile development`. Cài build qua mã QR EAS và chạy Metro bằng `npx.cmd expo start --dev-client`. EAS iOS trên thiết bị cần quyền ký Apple Developer Program. V0.3.0 và mô phỏng dùng Expo Go. [Tài liệu iOS development build](https://docs.expo.dev/tutorial/eas/ios-development-build-for-devices/)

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
