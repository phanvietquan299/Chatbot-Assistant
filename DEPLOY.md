# Demo qua Cloudflare Tunnel

Bản demo dùng Docker Compose 2.24.4 trở lên và có PostgreSQL, ChromaDB, Redis, dữ liệu tải lên riêng. Chỉ Nginx được mở trên `127.0.0.1:8080`. Frontend và API dùng chung hostname, với API dưới `/gateway/`.

## Khởi động trên máy chạy Docker

Tạo `.env.tunnel` từ `.env.example` và giới hạn quyền đọc bằng `chmod 600 .env.tunnel`. Đặt mật khẩu PostgreSQL và `SECRET_KEY` ngẫu nhiên trước khi chạy lần đầu. Đặt `ALLOWED_HOSTS=127.0.0.1,localhost,chat.example.com` và thay `chat.example.com` bằng hostname thật. Điền khóa của nhà cung cấp LLM nếu cần dùng chat. Nếu dùng Google Sign-In, đặt `GOOGLE_CLIENT_ID` và đăng ký origin HTTPS của demo trong Google Cloud.

```sh
docker compose --env-file .env.tunnel -f docker-compose.yml -f compose.tunnel.yml up -d --build --wait
curl -fsS http://127.0.0.1:8080/gateway/health/
```

Tạo quản trị viên mới cho bản demo bằng lệnh sau. Dữ liệu và tài khoản mẫu của bản dev không được nạp vào bản demo.

```sh
docker compose --env-file .env.tunnel -f docker-compose.yml -f compose.tunnel.yml exec backend python manage.py createsuperuser
```

## Gắn tên miền

1. Thêm tên miền vào Cloudflare DNS và giữ lại các bản ghi đang dùng. Nếu Cloudflare yêu cầu đổi nameserver, thực hiện ở Mắt Bão.
2. Tạo ứng dụng self-hosted trong Cloudflare Access cho hostname demo và cho phép email của người cần thử.
3. Trong Cloudflare Tunnel, tạo tunnel được quản lý từ dashboard. Thêm route cho hostname demo, đặt service là `http://frontend:80` và bật **Protect with Access**.
4. Lưu token của tunnel vào file `.env.tunnel-token` ở thư mục gốc, với quyền đọc giới hạn. File này được Git bỏ qua.

```sh
chmod 600 .env.tunnel-token
docker compose --env-file .env.tunnel -f docker-compose.yml -f compose.tunnel.yml --profile tunnel up -d --wait
```

Kiểm tra trang chủ và `/gateway/health/` qua HTTPS sau khi đăng nhập Cloudflare Access. Docker Desktop và máy chạy tunnel cần tiếp tục hoạt động để truy cập demo.
