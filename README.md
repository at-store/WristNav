# WristNav v0.2.1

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
