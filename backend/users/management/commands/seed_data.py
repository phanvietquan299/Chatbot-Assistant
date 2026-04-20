from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from users.models import User
from subjects.models import ExamSchedule, Subject, SubjectEnrollment
from chat.models import ChatSession, ChatMessage, Quiz, QuizAttempt
from activity_logs.models import ActivityLog


class Command(BaseCommand):
    help = 'Seed comprehensive data into the database'

    SAMPLE_LIMITS = {
        "teachers": 2,
        "students": 4,
        "subjects": 4,
        "max_subjects_per_student": 2,
        "chat_sessions_per_student": 1,
        "messages_per_session": 3,
        "activity_logs_per_user": 1,
    }

    DEMO_SUBJECT_CODES = ["CS101", "CS102", "CS201", "CS202", "CS301", "CS302", "MATH101", "MATH102", "MATH201", "ENG101", "ENG102"]

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING('🚀 Starting seed data...'))

        self._reset_demo_data()
        
        self._create_users()
        self._create_subjects()
        self._create_enrollments()
        self._create_exam_schedules()
        self._create_quizzes()
        self._create_chat_sessions()
        self._create_activity_logs()
        
        self.stdout.write(self.style.SUCCESS('\n✅ All data seeded successfully!'))
        self._print_summary()

    def _reset_demo_data(self):
        """Remove previous demo data so reseeding stays small and deterministic."""
        self.stdout.write(self.style.WARNING('\n🧹 Resetting previous demo data...'))

        demo_emails = [f"teacher{i}@example.com" for i in range(1, 6)] + [f"student{i}@example.com" for i in range(1, 21)]

        # Deleting users cascades to related demo chats/enrollments/attempts/logs.
        deleted_users, _ = User.objects.filter(email__in=demo_emails).delete()
        deleted_subjects, _ = Subject.objects.filter(subject_code__in=self.DEMO_SUBJECT_CODES).delete()
        deleted_logs, _ = ActivityLog.objects.all().delete()

        self.stdout.write(f'  ✓ Deleted demo users: {deleted_users}')
        self.stdout.write(f'  ✓ Deleted demo subjects: {deleted_subjects}')
        self.stdout.write(f'  ✓ Deleted old activity logs: {deleted_logs}')

    def _create_users(self):
        """Create a small sample set of users."""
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

        # Teachers (small sample)
        teachers_data = [
            ('teacher1', 'teacher1@example.com', 'Dr. Nguyễn Văn A', '0987654321'),
            ('teacher2', 'teacher2@example.com', 'Dr. Trần Thị B', '0987654322'),
        ]
        teachers_data = teachers_data[: self.SAMPLE_LIMITS["teachers"]]
        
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

        # Students (small sample)
        students_data = [
            ('student1', 'student1@example.com', 'Phạm Văn C', '0912345001'),
            ('student2', 'student2@example.com', 'Lê Thị D', '0912345002'),
            ('student3', 'student3@example.com', 'Hoàng Văn E', '0912345003'),
            ('student4', 'student4@example.com', 'Vũ Thị F', '0912345004'),
        ]
        students_data = students_data[: self.SAMPLE_LIMITS["students"]]
        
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
        """Create a small sample set of subjects."""
        self.stdout.write(self.style.WARNING('\n📚 Creating subjects...'))
        
        teachers = list(User.objects.filter(role=User.Role.TEACHER))
        
        subjects_data = [
            ('CS101', 'Introduction to Programming', 'Learn the basics of programming with Python', 3),
            ('CS102', 'Web Development Basics', 'HTML, CSS, and JavaScript fundamentals', 3),
            ('CS201', 'Data Structures', 'Advanced data structures and algorithms', 4),
            ('CS202', 'Database Design', 'SQL and relational database concepts', 4),
        ]
        subjects_data = subjects_data[: self.SAMPLE_LIMITS["subjects"]]
        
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
        
        for student in students:
            # Each student enrolls in 1-2 subjects
            num_subjects = random.randint(1, self.SAMPLE_LIMITS["max_subjects_per_student"])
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

    def _create_exam_schedules(self):
        """Create exam schedules for the agent tool and student queries"""
        self.stdout.write(self.style.WARNING('\n🗓️ Creating exam schedules...'))

        teachers = list(User.objects.filter(role=User.Role.TEACHER))
        subject_map = {subject.subject_code: subject for subject in Subject.objects.all()}
        schedule_data = [
            ('CS201', 'Final Exam - Data Structures', ExamSchedule.ExamType.FINAL, '2026-06-15', '08:00', '10:00', 'A101', 'Bring calculator and student card.'),
            ('CS202', 'Midterm Exam - Database Design', ExamSchedule.ExamType.MIDTERM, '2026-05-22', '13:30', '15:00', 'B203', 'Closed book exam.'),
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
        """Create a very small sample of chat sessions and messages."""
        self.stdout.write(self.style.WARNING('\n💬 Creating chat sessions...'))
        
        students = list(User.objects.filter(role=User.Role.STUDENT))[: self.SAMPLE_LIMITS["students"]]
        subjects = list(Subject.objects.all())
        
        import random
        
        session_titles = [
            'Need help with assignment',
            'Question about lecture',
            'Clarification on concepts',
        ]
        
        messages_data = [
            ('USER', 'Hi, I have a question about the assignment'),
            ('BOT', 'Hello! I\'m happy to help. What\'s your question?'),
            ('USER', 'How do I approach problem 3?'),
            ('BOT', 'Problem 3 requires you to use recursion. Here\'s a hint: think about the base case first.'),
        ]
        
        created_count = 0
        for student in students:
            num_sessions = self.SAMPLE_LIMITS["chat_sessions_per_student"]
            for _ in range(num_sessions):
                subject = random.choice(subjects)
                session = ChatSession.objects.create(
                    user=student,
                    subject=subject,
                    title=random.choice(session_titles)
                )
                
                # Add a few messages only
                num_messages = min(self.SAMPLE_LIMITS["messages_per_session"], len(messages_data))
                for j in range(num_messages):
                    sender, content = messages_data[j]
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
        """Create a very small sample of activity logs."""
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
        for user in users:
            num_logs = self.SAMPLE_LIMITS["activity_logs_per_user"]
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
        self.stdout.write(f'Exam Schedules: {ExamSchedule.objects.count()}')
        self.stdout.write(f'Quizzes: {Quiz.objects.count()}')
        self.stdout.write(f'Quiz Attempts: {QuizAttempt.objects.count()}')
        self.stdout.write(f'Chat Sessions: {ChatSession.objects.count()}')
        self.stdout.write(f'Chat Messages: {ChatMessage.objects.count()}')
        self.stdout.write(f'Activity Logs: {ActivityLog.objects.count()}')
        self.stdout.write(self.style.WARNING('='*60))
