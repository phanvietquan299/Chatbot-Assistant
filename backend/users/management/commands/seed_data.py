from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from users.models import User
from subjects.models import ExamSchedule, Subject, SubjectEnrollment
from documents.models import Document
from chat.models import ChatSession, ChatMessage, Quiz, QuizAttempt
from activity_logs.models import ActivityLog


class Command(BaseCommand):
    help = 'Seed comprehensive data into the database'

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING('🚀 Starting seed data...'))
        
        # Clear existing data if needed
        # User.objects.exclude(email='admin@example.com').delete()
        
        self._create_users()
        self._create_subjects()
        self._create_enrollments()
        self._create_documents()
        self._create_exam_schedules()
        self._create_quizzes()
        self._create_chat_sessions()
        self._create_activity_logs()
        
        self.stdout.write(self.style.SUCCESS('\n✅ All data seeded successfully!'))
        self._print_summary()

    def _create_users(self):
        """Create 20+ users: 1 admin, 5 teachers, 15+ students"""
        self.stdout.write(self.style.WARNING('\n📝 Creating users...'))
        
        # Admin
        if not User.objects.filter(email='admin@example.com').exists():
            User.objects.create_superuser(
                # username='admin', # username đc kế thừa từ AbstractUser
                email='admin@example.com',
                password='admin123',
                full_name='Administrator',
                role=User.Role.ADMIN
            )
            self.stdout.write('  ✓ Admin created')

        # Teachers (5 total)
        teachers_data = [
            ('teacher1', 'teacher1@example.com', 'Dr. Nguyễn Văn A', '0987654321'),
            ('teacher2', 'teacher2@example.com', 'Dr. Trần Thị B', '0987654322'),
            ('teacher3', 'teacher3@example.com', 'Assoc. Prof. Phạm Văn C', '0987654323'),
            ('teacher4', 'teacher4@example.com', 'Ms. Lê Thị D', '0987654324'),
            ('teacher5', 'teacher5@example.com', 'Prof. Hoàng Văn E', '0987654325'),
        ]
        
        for username, email, full_name, phone in teachers_data:
            if not User.objects.filter(email=email).exists():
                User.objects.create_user(
                    # username=username,
                    email=email,
                    password='pass123',
                    full_name=full_name,
                    phone=phone,
                    role=User.Role.TEACHER,
                    bio=f'Experienced teacher specializing in computer science'
                )
        self.stdout.write(f'  ✓ {len(teachers_data)} teachers created')

        # Students (20 total)
        students_data = [
            ('student1', 'student1@example.com', 'Phạm Văn C', '0912345001'),
            ('student2', 'student2@example.com', 'Lê Thị D', '0912345002'),
            ('student3', 'student3@example.com', 'Hoàng Văn E', '0912345003'),
            ('student4', 'student4@example.com', 'Vũ Thị F', '0912345004'),
            ('student5', 'student5@example.com', 'Đặng Văn G', '0912345005'),
            ('student6', 'student6@example.com', 'Ngô Thị H', '0912345006'),
            ('student7', 'student7@example.com', 'Bùi Văn I', '0912345007'),
            ('student8', 'student8@example.com', 'Tạ Thị J', '0912345008'),
            ('student9', 'student9@example.com', 'Dương Văn K', '0912345009'),
            ('student10', 'student10@example.com', 'Trịnh Thị L', '0912345010'),
            ('student11', 'student11@example.com', 'Phan Văn M', '0912345011'),
            ('student12', 'student12@example.com', 'Đoàn Thị N', '0912345012'),
            ('student13', 'student13@example.com', 'Quách Văn O', '0912345013'),
            ('student14', 'student14@example.com', 'Hàng Thị P', '0912345014'),
            ('student15', 'student15@example.com', 'Tô Văn Q', '0912345015'),
            ('student16', 'student16@example.com', 'Vương Thị R', '0912345016'),
            ('student17', 'student17@example.com', 'Đinh Văn S', '0912345017'),
            ('student18', 'student18@example.com', 'Kiều Thị T', '0912345018'),
            ('student19', 'student19@example.com', 'Xây Văn U', '0912345019'),
            ('student20', 'student20@example.com', 'Chử Thị V', '0912345020'),
        ]
        
        for username, email, full_name, phone in students_data:
            if not User.objects.filter(email=email).exists():
                User.objects.create_user(
                    # username=username,
                    email=email,
                    password='pass123',
                    full_name=full_name,
                    phone=phone,
                    role=User.Role.STUDENT,
                    bio=f'Enthusiastic student learning computer science'
                )
        self.stdout.write(f'  ✓ {len(students_data)} students created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total users: {User.objects.count()}'))

    def _create_subjects(self):
        """Create 10+ subjects"""
        self.stdout.write(self.style.WARNING('\n📚 Creating subjects...'))
        
        teachers = list(User.objects.filter(role=User.Role.TEACHER))
        
        subjects_data = [
            ('CS101', 'Introduction to Programming', 'Learn the basics of programming with Python', 3),
            ('CS102', 'Web Development Basics', 'HTML, CSS, and JavaScript fundamentals', 3),
            ('CS201', 'Data Structures', 'Advanced data structures and algorithms', 4),
            ('CS202', 'Database Design', 'SQL and relational database concepts', 4),
            ('CS301', 'Web Applications', 'Building scalable web applications with Django', 4),
            ('CS302', 'Frontend Development', 'React and modern JavaScript frameworks', 4),
            ('MATH101', 'Calculus I', 'Differential and integral calculus', 3),
            ('MATH102', 'Linear Algebra', 'Vectors, matrices, and transformations', 3),
            ('MATH201', 'Discrete Mathematics', 'Set theory, logic, and combinatorics', 3),
            ('ENG101', 'Technical English', 'English for computer scientists', 2),
            ('ENG102', 'Business Communication', 'Professional writing and presentation', 2),
        ]
        
        created_count = 0
        for code, name, desc, credits in subjects_data:
            if not Subject.objects.filter(subject_code=code).exists():
                subject = Subject.objects.create(
                    subject_code=code,
                    subject_name=name,
                    description=desc,
                    credits=credits
                )
                # Assign random teachers
                import random
                assigned_teachers = random.sample(teachers, min(2, len(teachers)))
                subject.teachers.set(assigned_teachers)
                created_count += 1
        
        self.stdout.write(f'  ✓ {created_count} subjects created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total subjects: {Subject.objects.count()}'))

    def _create_enrollments(self):
        """Create 20+ subject enrollments"""
        self.stdout.write(self.style.WARNING('\n📋 Creating enrollments...'))
        
        students = list(User.objects.filter(role=User.Role.STUDENT))
        subjects = list(Subject.objects.all())
        
        import random
        created_count = 0
        
        for student in students[:15]:  # First 15 students
            # Each student enrolls in 1-3 subjects
            num_subjects = random.randint(1, 3)
            for subject in random.sample(subjects, min(num_subjects, len(subjects))):
                if not SubjectEnrollment.objects.filter(
                    student=student, subject=subject
                ).exists():
                    status = random.choice([
                        SubjectEnrollment.EnrollmentStatus.ACTIVE,
                        SubjectEnrollment.EnrollmentStatus.COMPLETED
                    ])
                    grade = random.randint(6, 10) if status == SubjectEnrollment.EnrollmentStatus.COMPLETED else None
                    
                    SubjectEnrollment.objects.create(
                        subject=subject,
                        student=student,
                        status=status,
                        grade=grade,
                        enrolled_date=timezone.now() - timedelta(days=random.randint(30, 365))
                    )
                    created_count += 1
        
        self.stdout.write(f'  ✓ {created_count} enrollments created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total enrollments: {SubjectEnrollment.objects.count()}'))

    def _create_documents(self):
        """Create 20+ documents across subjects"""
        self.stdout.write(self.style.WARNING('\n📄 Creating documents...'))
        
        subjects = list(Subject.objects.all())
        teachers = list(User.objects.filter(role=User.Role.TEACHER))
        
        import random
        
        documents_data = [
            ('Lecture Notes 1', 'Introduction to variables and data types', Document.DocumentType.LECTURE, 1024),
            ('Lecture Notes 2', 'Control flow and functions', Document.DocumentType.LECTURE, 1536),
            ('Assignment 1', 'Write a program to solve quadratic equations', Document.DocumentType.ASSIGNMENT, 512),
            ('Assignment 2', 'Implement sorting algorithms', Document.DocumentType.ASSIGNMENT, 768),
            ('Exam Preparation Guide', 'Key topics and practice problems', Document.DocumentType.REFERENCE, 2048),
            ('Sample Exam 2024', 'Previous year exam paper', Document.DocumentType.EXAM, 1280),
            ('Python Cheat Sheet', 'Quick reference for Python syntax', Document.DocumentType.REFERENCE, 512),
            ('Algorithm Complexity', 'Big O notation and performance', Document.DocumentType.LECTURE, 1792),
            ('Database Design Patterns', 'Normalization and schema design', Document.DocumentType.LECTURE, 2048),
            ('SQL Tutorial', 'Basic SQL queries and joins', Document.DocumentType.REFERENCE, 1024),
            ('HTML5 Guide', 'Semantic HTML elements', Document.DocumentType.LECTURE, 1536),
            ('CSS Styling Tips', 'Advanced CSS techniques', Document.DocumentType.REFERENCE, 1280),
            ('JavaScript ES6', 'Modern JavaScript features', Document.DocumentType.LECTURE, 2048),
            ('React Components', 'Building reusable React components', Document.DocumentType.LECTURE, 2560),
            ('Web Project 1', 'Build a personal portfolio website', Document.DocumentType.ASSIGNMENT, 1024),
            ('Calculus Formulas', 'Essential calculus equations', Document.DocumentType.REFERENCE, 512),
            ('Linear Algebra Problems', 'Practice problems with solutions', Document.DocumentType.ASSIGNMENT, 1536),
            ('Discrete Math Examples', 'Examples of combinatorics problems', Document.DocumentType.REFERENCE, 1024),
            ('Technical Writing Guide', 'How to write technical documentation', Document.DocumentType.REFERENCE, 768),
            ('Presentation Tips', 'Best practices for technical presentations', Document.DocumentType.REFERENCE, 640),
            ('Career Development', 'Resume and interview preparation', Document.DocumentType.REFERENCE, 1024),
            ('Research Paper Template', 'Format for academic papers', Document.DocumentType.REFERENCE, 512),
        ]
        
        created_count = 0
        for title, desc, file_type, file_size in documents_data:
            subject = random.choice(subjects)
            teacher = random.choice(teachers)
            
            Document.objects.create(
                subject=subject,
                uploaded_by=teacher,
                title=title,
                description=desc,
                file_path=f'/documents/{title.replace(" ", "_")}.pdf',
                file_type=file_type,
                file_size=file_size,
                is_active=True
            )
            created_count += 1
        
        self.stdout.write(f'  ✓ {created_count} documents created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total documents: {Document.objects.count()}'))

    def _create_exam_schedules(self):
        """Create exam schedules for the agent tool and student queries"""
        self.stdout.write(self.style.WARNING('\n🗓️ Creating exam schedules...'))

        teachers = list(User.objects.filter(role=User.Role.TEACHER))
        subject_map = {subject.subject_code: subject for subject in Subject.objects.all()}
        schedule_data = [
            ('CS201', 'Final Exam - Data Structures', ExamSchedule.ExamType.FINAL, '2026-06-15', '08:00', '10:00', 'A101', 'Bring calculator and student card.'),
            ('CS202', 'Midterm Exam - Database Design', ExamSchedule.ExamType.MIDTERM, '2026-05-22', '13:30', '15:00', 'B203', 'Closed book exam.'),
            ('CS301', 'Final Exam - Web Applications', ExamSchedule.ExamType.FINAL, '2026-06-18', '09:00', '11:00', 'C105', 'Focus on Django and REST API.'),
            ('MATH101', 'Final Exam - Calculus I', ExamSchedule.ExamType.FINAL, '2026-06-20', '07:30', '09:30', 'D201', 'No formula sheet unless approved.'),
        ]

        created_count = 0
        for subject_code, title, exam_type, exam_date, start_time, end_time, room, notes in schedule_data:
            subject = subject_map.get(subject_code)
            if not subject:
                continue

            if ExamSchedule.objects.filter(subject=subject, title=title, exam_date=exam_date).exists():
                continue

            ExamSchedule.objects.create(
                subject=subject,
                title=title,
                exam_type=exam_type,
                exam_date=exam_date,
                start_time=start_time,
                end_time=end_time,
                room=room,
                notes=notes,
                created_by=teachers[0] if teachers else None,
                is_active=True,
            )
            created_count += 1

        self.stdout.write(f'  ✓ {created_count} exam schedules created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total exam schedules: {ExamSchedule.objects.count()}'))

    def _create_quizzes(self):
        """Create sample quizzes and a few attempts for testing the quiz workflow"""
        self.stdout.write(self.style.WARNING('\n📝 Creating quizzes...'))

        teachers = list(User.objects.filter(role=User.Role.TEACHER))
        students = list(User.objects.filter(role=User.Role.STUDENT))
        subject_map = {subject.subject_code: subject for subject in Subject.objects.all()}

        quiz_data = [
            (
                'CS101',
                'Python Basics Quiz',
                'Quiz on variables, loops, and functions',
                '1',
                [
                    {
                        'question': 'Python là ngôn ngữ gì?',
                        'options': ['A. Biên dịch', 'B. Thông dịch', 'C. Hệ điều hành', 'D. CSDL'],
                        'correct_option': 'B',
                        'explanation': 'Python thường được dùng như một ngôn ngữ thông dịch.',
                    },
                    {
                        'question': 'Vòng lặp nào dùng để lặp qua một dãy?',
                        'options': ['A. for', 'B. if', 'C. def', 'D. return'],
                        'correct_option': 'A',
                        'explanation': 'for thường dùng để duyệt qua iterable.',
                    },
                ],
            ),
            (
                'CS201',
                'Data Structures Quiz',
                'Stack, queue, tree, and graph basics',
                '2',
                [
                    {
                        'question': 'Stack tuân theo nguyên tắc nào?',
                        'options': ['A. FIFO', 'B. LIFO', 'C. Random', 'D. Sorted'],
                        'correct_option': 'B',
                        'explanation': 'Stack là Last In First Out.',
                    },
                    {
                        'question': 'Queue tuân theo nguyên tắc nào?',
                        'options': ['A. LIFO', 'B. FIFO', 'C. DFS', 'D. BFS'],
                        'correct_option': 'B',
                        'explanation': 'Queue là First In First Out.',
                    },
                    {
                        'question': 'Cây nhị phân có tối đa bao nhiêu con ở mỗi node?',
                        'options': ['A. 1', 'B. 2', 'C. 3', 'D. 4'],
                        'correct_option': 'B',
                        'explanation': 'Binary tree có tối đa 2 child.',
                    },
                ],
            ),
            (
                'CS202',
                'SQL Practice Quiz',
                'Normalization, joins, and keys',
                '1',
                [
                    {
                        'question': 'Primary key dùng để làm gì?',
                        'options': ['A. Định danh bản ghi', 'B. Tạo index', 'C. Tạo view', 'D. Chạy query'],
                        'correct_option': 'A',
                        'explanation': 'Primary key định danh duy nhất mỗi bản ghi.',
                    },
                    {
                        'question': 'JOIN nào dùng để lấy tất cả bản ghi bên trái?',
                        'options': ['A. INNER JOIN', 'B. LEFT JOIN', 'C. RIGHT JOIN', 'D. CROSS JOIN'],
                        'correct_option': 'B',
                        'explanation': 'LEFT JOIN giữ toàn bộ dòng bên trái.',
                    },
                ],
            ),
            (
                'CS301',
                'Web Apps Quiz',
                'Django, APIs, and HTTP basics',
                '3',
                [
                    {
                        'question': 'HTTP method nào thường dùng để lấy dữ liệu?',
                        'options': ['A. GET', 'B. POST', 'C. PUT', 'D. DELETE'],
                        'correct_option': 'A',
                        'explanation': 'GET thường dùng để truy vấn dữ liệu.',
                    },
                    {
                        'question': 'REST API thường trả về định dạng nào?',
                        'options': ['A. XML only', 'B. JSON', 'C. CSV only', 'D. DOCX'],
                        'correct_option': 'B',
                        'explanation': 'JSON là format phổ biến nhất cho REST API.',
                    },
                ],
            ),
        ]

        created_count = 0
        created_quizzes: list[Quiz] = []

        for subject_code, title, description, chapter, questions in quiz_data:
            subject = subject_map.get(subject_code)
            if not subject:
                continue

            quiz, created = Quiz.objects.get_or_create(
                subject=subject,
                title=title,
                defaults={
                    'description': description,
                    'chapter': chapter,
                    'questions': questions,
                    'is_generated': True,
                    'created_by': teachers[0] if teachers else None,
                    'is_active': True,
                },
            )
            if created:
                created_count += 1
            else:
                quiz.description = description
                quiz.chapter = chapter
                quiz.questions = questions
                quiz.is_generated = True
                if not quiz.created_by and teachers:
                    quiz.created_by = teachers[0]
                quiz.is_active = True
                quiz.save(update_fields=['description', 'chapter', 'questions', 'is_generated', 'created_by', 'is_active', 'updated_at'])

            created_quizzes.append(quiz)

        active_students = list(
            User.objects.filter(role=User.Role.STUDENT, subject_enrollments__status=SubjectEnrollment.EnrollmentStatus.ACTIVE)
            .distinct()
            .order_by('id')
        )

        attempt_count = 0
        for quiz in created_quizzes:
            enrolled_student = (
                User.objects.filter(
                    role=User.Role.STUDENT,
                    subject_enrollments__subject=quiz.subject,
                    subject_enrollments__status=SubjectEnrollment.EnrollmentStatus.ACTIVE,
                )
                .distinct()
                .order_by('id')
                .first()
            )
            if not enrolled_student:
                continue

            if not QuizAttempt.objects.filter(quiz=quiz, student=enrolled_student).exists():
                QuizAttempt.objects.create(
                    quiz=quiz,
                    student=enrolled_student,
                    answers=[
                        {
                            'question_index': 0,
                            'selected_option': quiz.questions[0].get('correct_option', 'A'),
                            'correct_option': quiz.questions[0].get('correct_option', 'A'),
                            'is_correct': True,
                        }
                    ],
                    score=10.0,
                    total_questions=len(quiz.questions),
                    metadata={'seeded': True},
                )
                attempt_count += 1

        self.stdout.write(f'  ✓ {created_count} quizzes created or refreshed')
        self.stdout.write(f'  ✓ {attempt_count} quiz attempts created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total quizzes: {Quiz.objects.count()}'))
        self.stdout.write(self.style.SUCCESS(f'✓ Total quiz attempts: {QuizAttempt.objects.count()}'))

    def _create_chat_sessions(self):
        """Create 15+ chat sessions with messages"""
        self.stdout.write(self.style.WARNING('\n💬 Creating chat sessions...'))
        
        students = list(User.objects.filter(role=User.Role.STUDENT))[:10]
        subjects = list(Subject.objects.all())
        
        import random
        
        session_titles = [
            'Need help with assignment',
            'Question about lecture',
            'Debugging help',
            'Clarification on concepts',
            'Project guidance',
            'Exam preparation',
            'Algorithm explanation',
            'Database design help',
            'Frontend issues',
            'Code review request',
            'Performance optimization',
            'Best practices discussion',
            'Career advice',
            'Learning resources',
            'Study tips',
        ]
        
        messages_data = [
            ('USER', 'Hi, I have a question about the assignment'),
            ('BOT', 'Hello! I\'m happy to help. What\'s your question?'),
            ('USER', 'How do I approach problem 3?'),
            ('BOT', 'Problem 3 requires you to use recursion. Here\'s a hint: think about the base case first.'),
            ('USER', 'Can you explain more?'),
            ('BOT', 'Sure! The base case is when the input reaches 0. Then work backwards.'),
            ('USER', 'Got it! Thank you'),
            ('BOT', 'You\'re welcome! Feel free to ask if you have more questions.'),
            ('USER', 'I\'m stuck on the data structures problem'),
            ('BOT', 'Which part are you struggling with?'),
            ('USER', 'Implementing the binary tree traversal'),
            ('BOT', 'Try using a queue for level-order traversal'),
            ('USER', 'Thanks for the tip!'),
            ('BOT', 'Good luck with your assignment!'),
        ]
        
        created_count = 0
        for i, student in enumerate(students):
            num_sessions = random.randint(1, 3)
            for _ in range(num_sessions):
                subject = random.choice(subjects)
                session = ChatSession.objects.create(
                    user=student,
                    subject=subject,
                    title=random.choice(session_titles)
                )
                
                # Add random messages
                num_messages = random.randint(2, 8)
                for j in range(num_messages):
                    sender, content = random.choice(messages_data)
                    ChatMessage.objects.create(
                        session=session,
                        sender=sender,
                        content=content,
                        metadata={'confidence': random.uniform(0.7, 1.0)} if sender == 'BOT' else {}
                    )
                created_count += 1
        
        self.stdout.write(f'  ✓ {created_count} chat sessions created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total chat sessions: {ChatSession.objects.count()}'))
        self.stdout.write(self.style.SUCCESS(f'✓ Total chat messages: {ChatMessage.objects.count()}'))

    def _create_activity_logs(self):
        """Create 25+ activity logs"""
        self.stdout.write(self.style.WARNING('\n📊 Creating activity logs...'))
        
        users = list(User.objects.all())
        
        import random
        
        actions = [
            ActivityLog.ActionType.LOGIN,
            ActivityLog.ActionType.LOGOUT,
            ActivityLog.ActionType.UPLOAD,
            ActivityLog.ActionType.DOWNLOAD,
            ActivityLog.ActionType.ENROLL,
            ActivityLog.ActionType.MESSAGE,
            ActivityLog.ActionType.CREATE,
            ActivityLog.ActionType.UPDATE,
            ActivityLog.ActionType.VIEW,
        ]
        
        descriptions = [
            'User logged in successfully',
            'User logged out',
            'Document uploaded to system',
            'Document downloaded',
            'Student enrolled in subject',
            'Chat message sent',
            'New resource created',
            'Profile updated',
            'Content viewed',
            'Assignment submitted',
            'Grade received',
            'Certificate generated',
        ]
        
        created_count = 0
        for user in users[:15]:
            num_logs = random.randint(1, 3)
            for _ in range(num_logs):
                ActivityLog.objects.create(
                    user=user,
                    action=random.choice(actions),
                    description=random.choice(descriptions),
                    ip_address=f'192.168.{random.randint(0, 255)}.{random.randint(1, 255)}',
                    user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
                    created_at=timezone.now() - timedelta(days=random.randint(0, 30))
                )
                created_count += 1
        
        self.stdout.write(f'  ✓ {created_count} activity logs created')
        self.stdout.write(self.style.SUCCESS(f'✓ Total activity logs: {ActivityLog.objects.count()}'))

    def _print_summary(self):
        """Print database summary"""
        self.stdout.write(self.style.WARNING('\n' + '='*60))
        self.stdout.write(self.style.WARNING('📊 DATABASE SUMMARY'))
        self.stdout.write(self.style.WARNING('='*60))
        self.stdout.write(f'Users: {User.objects.count()}')
        self.stdout.write(f'Subjects: {Subject.objects.count()}')
        self.stdout.write(f'Enrollments: {SubjectEnrollment.objects.count()}')
        self.stdout.write(f'Documents: {Document.objects.count()}')
        self.stdout.write(f'Exam Schedules: {ExamSchedule.objects.count()}')
        self.stdout.write(f'Quizzes: {Quiz.objects.count()}')
        self.stdout.write(f'Quiz Attempts: {QuizAttempt.objects.count()}')
        self.stdout.write(f'Chat Sessions: {ChatSession.objects.count()}')
        self.stdout.write(f'Chat Messages: {ChatMessage.objects.count()}')
        self.stdout.write(f'Activity Logs: {ActivityLog.objects.count()}')
        self.stdout.write(self.style.WARNING('='*60))
