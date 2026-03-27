# Fullstack Project

This project is a full-stack web application built using a modern technology stack. The backend is developed with Django REST Framework, which provides a powerful and scalable RESTful API to handle business logic, authentication, and data processing. The API is responsible for managing requests from the client, interacting with the database, and returning structured JSON responses.

The frontend is implemented using React with TypeScript and now follows a `chatbot-ui`-style chat workspace. It communicates with the Django REST API directly and falls back to mock data when the Django chat endpoints are unavailable. Supabase is not used in this integration.

For data storage, the application uses PostgreSQL, a robust and highly reliable relational database management system. PostgreSQL is used to store and manage all application data, ensuring data integrity, performance, and scalability for production-level systems.

Overall, this architecture follows a separated frontend-backend structure, where the React client handles the user interface and user interactions, while the Django REST API manages server-side logic and database operations. This approach improves maintainability, scalability, and flexibility for future development.

```
fullstack_project/
├── docker-compose.yml          # Docker orchestration
├── .env.example                # Environment variables sample
├── .gitignore                  # Git ignore rules
├── README.md                   # Documentation
├── process.md                  # Development process
│
├── backend/                    # Django REST API
│   ├── Dockerfile              # Backend container
│   ├── entrypoint.sh           # Container entry script
│   ├── manage.py               # Django management
│   ├── requirements.txt        # Python dependencies
│   ├── testAPI.py              # API testing script
│   ├── Fix_config_note.md      # Config notes
│   │
│   ├── core/                   # Django core config
│   │   ├── __init__.py
│   │   ├── settings.py         # Django settings
│   │   ├── urls.py             # URL routing
│   │   ├── asgi.py             # ASGI config
│   │   ├── wsgi.py             # WSGI config
│   │   ├── jwt.py              # JWT handling
│   │   └── auth_jwt.py         # JWT authentication
│   │
│   ├── users/                  # Users app
│   │   ├── __init__.py
│   │   ├── admin.py            # Admin panel
│   │   ├── apps.py             # App config
│   │   ├── models.py           # Database models
│   │   ├── serializers.py      # DRF serializers
│   │   ├── views.py            # API views
│   │   ├── urls.py             # App routing
│   │   ├── tests.py            # Testing
│   │   │
│   │   ├── fixtures/           # Fake data
│   │   │   └── users.json
│   │   │
│   │   ├── management/         # Custom commands
│   │   │   ├── __init__.py
│   │   │   └── commands/
│   │   │       ├── __init__.py
│   │   │       ├── load_fixture.py
│   │   │       └── seed_data.py
│   │   │
│   │   └── migrations/         # Database migrations
│   │       ├── __init__.py
│   │       ├── 0001_initial.py
│   │       ├── 0002_remove_user_username.py
│   │
│   ├── chat/                   # Chat module
│   │   ├── __init__.py
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   ├── serializers.py
│   │   ├── tests.py
│   │   └── migrations/
│   │       └── __init__.py
│   │
│   ├── documents/              # Document management
│   │   ├── __init__.py
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   ├── serializers.py
│   │   ├── tests.py
│   │   └── migrations/
│   │       └── __init__.py
│   │
│   ├── subjects/               # Subject/domain logic
│   │   ├── __init__.py
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   ├── serializers.py
│   │   ├── tests.py
│   │   └── migrations/
│   │       └── __init__.py
│   │
│   └── activity_logs/          # Activity tracking
│       ├── __init__.py
│       ├── admin.py
│       ├── apps.py
│       ├── models.py
│       ├── views.py
│       ├── urls.py
│       ├── serializers.py
│       ├── tests.py
│       └── migrations/
│           └── __init__.py
│
└── frontend/                   # React TypeScript App
    ├── Dockerfile              # Frontend container
    ├── .gitignore              # Git ignore
    ├── README.md               # Frontend docs
    ├── index.html              # Main HTML
    ├── package.json            # Node dependencies
    ├── package-lock.json       # Lock dependencies
    ├── vite.config.ts          # Vite configuration
    ├── eslint.config.js        # Linting rules
    ├── tsconfig.json           # TypeScript config
    ├── tsconfig.app.json       # App TS config
    ├── tsconfig.node.json      # Node TS config
    │
    ├── public/                 # Static assets
    │   └── vite.svg
    │
    └── src/
        ├── main.tsx            # Entry point
        ├── App.tsx             # App component
        ├── App.css             # Styles
        ├── index.css           # Global styles
        │
        ├── assets/             # Images/icons
        │   └── react.svg
        │
        ├── pages/              # Main pages
        │   ├── Dashboard.tsx
        │   └── Login.tsx
        │
        └── styles/             # Page styles
            ├── Dashboard.css
            └── Login.css
```

### Prerequisites
- Docker Desktop (chạy trên Mac/Windows/Linux)
- Docker Compose

### Câu Lệnh Chạy Bằng Docker

**1. Khởi động toàn bộ stack (db, chroma, redis, backend, celery, frontend):**
```bash
cd /Users/zitqan/Documents/FullStack/fullstack_project
docker compose up --build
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
- UI theo phong cách `chatbot-ui`
- Dùng Django backend hoặc mock fallback nếu backend chat chưa sẵn sàng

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

### **Load fixture (JSON)
```bash
docker-compose exec backend python manage.py loaddata users/fixtures/initial_data.json
```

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
