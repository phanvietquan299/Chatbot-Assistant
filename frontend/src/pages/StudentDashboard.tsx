// StudentDashboard — re-exports StudentLayout so the /student route still works
// Real student pages live under /student/* (handled by StudentLayout → StudentOverview, etc.)
export { StudentLayout as StudentDashboardPage } from '../components/student/StudentLayout'
