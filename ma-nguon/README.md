# Hướng dẫn bảo trì Nhất Quán

Dành cho người (hoặc một AI lập trình bất kỳ) tiếp quản app. Người học không cần đọc file này.

## App hoạt động thế nào

App là trang tĩnh, không có máy chủ, không có chi phí. GitHub Pages phục vụ các file ở thư mục gốc của kho: `index.html`, `data-<mã>.js`, `sw.js`, `icon.png`, `manifest.webmanifest`. Các file đó được tạo ra từ thư mục này, **đừng sửa tay**.

Không cần ai trông coi thì app vẫn chạy. Chỉ có phần AI phụ thuộc Google: app tự lấy danh sách mô hình Gemini flash mới nhất, cái nào hỏng hoặc hết lượt thì thử cái kế tiếp. Nếu Gemini ngừng hẳn, trang "Bài mới do AI soạn" vẫn dùng được với AI khác bằng cách sao chép và dán.

## Dựng lại app

Cần Node.js 20 trở lên.

```
cd ma-nguon
npm install
node build.cjs
```

Lệnh trên ghi bản web mới ra thư mục gốc của kho. Xem thử: `npx http-server ..` rồi mở địa chỉ hiện ra. Đẩy lên nhánh `main`, sau 1 đến 2 phút trang tự cập nhật.

Muốn có một file duy nhất mở được khi không có mạng: `MOTFILE=app.html node build.cjs`.

## Các file

| File | Nội dung |
|---|---|
| `lessons.txt` | 24 bài nền tảng |
| `khoa/1.txt` … `khoa/6.txt` | Khóa HSK 1–2, 3, 4, 5, 6, 7–9; tên khóa ở `khoa/khoa.json` |
| `nguphap.txt` | 56 điểm ngữ pháp và bài viết câu |
| `viet.txt` | Bài viết đoạn cho HSK 1–4 |
| `chamthu.txt` | 40 câu có đáp án để đo AI chấm bài |
| `terms.txt`, `readings.cjs` | Thuật ngữ kinh tế, kho bài đọc |
| `fix.txt`, `notes.txt` | Sửa nghĩa từ điển, ghi chú Hán Việt |
| `app.js`, `look.js`, `app.css` | Chương trình, hình vẽ, giao diện |
| `pitch.js` | Đo cao độ giọng nói để chấm thanh điệu |
| `khoa.cjs`, `build.cjs` | Đọc nội dung và dựng app |
| `du-lieu/` | Từ điển, danh sách HSK, âm Hán Việt, giọng người bản xứ |

## Quy tắc bắt buộc để không làm mất tiến độ của người học

Tiến độ nằm trong trình duyệt, khóa `tiengtrung1`, và nhận ra bài học theo **vị trí** trong file.

1. Với `lessons.txt`, `nguphap.txt`, `viet.txt`, `khoa/*.txt`: chỉ thêm bài vào **cuối file**. Không chèn vào giữa, không xóa, không đổi thứ tự. Sửa chữ bên trong một bài thì được.
2. Không đổi tên khóa `tiengtrung1` và không đổi cấu trúc dữ liệu cũ; chỉ thêm trường mới.

## Định dạng `khoa/N.txt`

```
## Tên phần|中文
# Tên bài|mô tả ngắn
g|Tên ngữ pháp|Giải thích (có thể bỏ)
w|价格=giá cả;上涨=tăng;行[háng]=hàng, ngành
价格上涨了。|Giá đã tăng.
@d Hội thoại|mô tả
A: 你好！|Xin chào!
B: 你好！|Xin chào!
@n Bài nghe|mô tả
@r Bài đọc|mô tả
@v Bài viết|mô tả
?câu hỏi|*đáp án đúng|sai|sai
!ghi chú|https://nguồn
```

Mỗi bài từ vựng nên có 8 đến 25 từ và ít nhất 2 câu dùng chính các từ đó. Trong bài viết `@v`: `!đề|中文|tiếng Việt`, `!ý|yêu cầu`, `!mẫu|中文|tiếng Việt`, sau đó là các câu của bài mẫu. Phần ôn cuối chặng được tạo tự động.

Định dạng `nguphap.txt`: `e|` giải thích, `x|sai|đúng|vì sao`, `s|` câu mẫu, `f|` điền chỗ trống, `t|` dịch câu, `o|` tự đặt câu.

## AI chấm bài

Tiêu chí chấm nằm ở `RULE` trong `app.js`. App không train mô hình; app gửi đề, câu mẫu, điểm ngữ pháp, cấp độ, rồi tự soát kết quả: lỗi không trích đúng chữ trong bài thì bỏ, câu AI không chắc thì hỏi lại lần hai. Trang "Đo AI chấm bài" chạy bộ `chamthu.txt`. Mỗi lần sửa `RULE` nên đo lại trước và sau.

## Nội dung đã kiểm và chưa kiểm

- Đã kiểm bằng máy: đủ từ theo danh sách HSK 3.0, câu mẫu có dùng từ của bài, mọi câu hỏi có đáp án, mọi bài mở được.
- Nghĩa từ, câu mẫu, bài đọc và ngữ pháp do AI soạn, **chưa có giáo viên tiếng Trung duyệt**.
- Bài đọc nghiên cứu là bản tóm tắt viết lại từ trang tóm tắt công khai, có đường dẫn nguồn; câu nào là diễn giải thì có ghi.

## Giấy phép dữ liệu

- `du-lieu/CVDICT.u8`: CVDICT, CC BY-SA 4.0, xem `CVDICT-README.md`
- `du-lieu/hanviet.csv`: hanviet-pinyin-wordlist, xem `hanviet-LICENSE.txt`
- `du-lieu/hsk.json`: rút gọn từ complete-hsk-vocabulary
- `du-lieu/giong/`: Audio-CMN, CC BY-SA 4.0, đã nén nhỏ
