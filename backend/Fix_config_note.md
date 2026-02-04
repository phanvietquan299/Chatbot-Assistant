**Trang admin**

- Vì Django chạy trên Gunicorn không tự phục vụ static files, nên trang Admin bị lỗi CSS và font. 

- Thêm **whitenoise** ở requierments.txt và sửa file core/setting ở **MIDDLEWARE**

**chạy seeds data**

- Do tên fields ở fixture và mode khong khớp (name != full_name). sửa lại cho đồng bộ

- Do kế thừa user mặc định của Dijango nên biến username đc kế thừa, do khong khai báo gì nên nó là rỗng và khi tạo sẽ bị trùng và lỗi do mặc định nó là primary key -> Override, khai báo None.

- Bỏ 'email' ra khỏi REQUIRED_FIELDS vì dùng nó làm USERNAME

 **Muốn chạy đơn giản là docker-compose up**

 - Chạy như scrip để nó tự migrate load data và chạy server
 - Viết ****entrypoint.sh** và set nó như ENTRYPOINT

 sau đó vẫn phải tạo user 

 **docker-compose run --entrypoint "" backend python manage.py createsuperuser**
