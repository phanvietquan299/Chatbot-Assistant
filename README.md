# Fullstack Project

Fullstack application với Django REST API, React TypeScript frontend, và PostgreSQL database.


```
fullstack_project/
├── docker-compose.yml          # Docker orchestration
├── .env                         # Environment variables
├── README.md                    # Documentation
│
├── backend/                     # Django REST API
│   ├── Dockerfile              # Backend container
│   ├── manage.py               # Django management
│   ├── requirements.txt         # Python dependencies
│   ├── core/
│   │   ├── settings.py         # Django settings
│   │   ├── urls.py             # URL routing
│   │   ├── asgi.py             # ASGI config
│   │   └── wsgi.py             # WSGI config
│   └── users/                  # Users app
│       ├── models.py           # Database models
│       ├── views.py            # API views
│       ├── admin.py            # Admin panel
│       ├── fixtures/           # Fake data
│       ├── management/         # Custom commands
│       └── migrations/         # Database migrations
│
└── frontend/                    # React TypeScript App
    ├── Dockerfile              # Frontend container
    ├── package.json            # Node dependencies
    ├── vite.config.ts          # Vite configuration
    ├── tsconfig.json           # TypeScript config
    ├── index.html              # Main HTML
    ├── src/
    │   ├── main.tsx            # Entry point
    │   ├── App.tsx             # App component
    │   ├── App.css             # Styles
    │   └── index.css           # Global styles
    └── public/                 # Static assets
```

### Prerequisites
- Docker Desktop (chạy trên Mac/Windows/Linux)
- Docker Compose

### Câu Lệnh Chạy

**1. Khởi động 3 services (db, backend, frontend):**
```bash
cd /Users/zitqan/Desktop/fullstack_project
docker-compose up -d
```

**2. Kiểm tra trạng thái services:**
```bash
docker-compose ps
```

**3. Xem logs:**
```bash
docker-compose logs -f backend     # Backend logs
docker-compose logs -f frontend    # Frontend logs
docker-compose logs -f db          # Database logs
```

**4. Dừng services:**
```bash
docker-compose down
```

**5. Rebuild images:**
```bash
docker-compose build
```

**6. Xóa hết containers và volumes:**
```bash
docker-compose down -v
```


### **Frontend** 
- URL: http://localhost:5173
- Ứng dụng React TypeScript

### **Backend API**
- URL: http://localhost:8000
- Django Admin: http://localhost:8000/admin

### **Database (PostgreSQL)**
- Host: localhost:5432
- Database: django_db
- Username: postgres
- Password: fullstack123

---

## Migrations & Fake Data

### **Fake Data Đã Load**
5 users mẫu đã được tạo:
- Nguyễn Văn A (nguyenvana@example.com)
- Trần Thị B (tranthib@example.com)
- Phạm Văn C (phamvanc@example.com)
- Lê Thị D (lethid@example.com)
- Hoàng Văn E (hoangvane@example.com)

### **Tạo Migration**
```bash
docker-compose exec backend python manage.py makemigrations
```

### **Chạy Migration**
```bash
docker-compose exec backend python manage.py migrate
```

### **Load Fake Data**
```bash
docker-compose exec backend python manage.py load_fixture
```

### **Xem Users**
```bash
docker-compose exec backend python manage.py shell
>>> from users.models import User
>>> list(User.objects.all().values())
```

---

## Tạo Admin User

```bash
docker-compose exec backend python manage.py createsuperuser
```
Admin URL: http://localhost:8000/admin

---

## Cấu Hình Environment

Tạo File `.env` chứa:
```
POSTGRES_DB=django_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=fullstack123
DB_HOST=db
DB_PORT=5432
SECRET_KEY=django-insecure-pz4y_18366rwcw5#!itav$4gxmnhuh7vd&kwls29rk#j8x!(g_
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,backend
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

## Stack Công Nghệ

### Backend
- Django 6.0.1
- Django REST Framework
- PostgreSQL 15
- Gunicorn (WSGI server)

### Frontend
- React 19.2.0
- TypeScript 5.9.3
- Vite 7.2.4
- Node 20

### Infrastructure
- Docker & Docker Compose
- PostgreSQL 15
- Linux (Alpine/Slim images)
