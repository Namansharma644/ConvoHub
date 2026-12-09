import './App.css'
import {
  Routes,
  Route,
  Link,
  Navigate,
  useParams
} from "react-router";
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoginForm from './components/LoginForm.jsx';
import LogoutButton from './components/LogOutButton.jsx';


function RegisterPage() {
  return <h1>Register Page</h1>;
}

function DashboardPage() {
  return (
    <>
      <h1>ConvoHub Dashboard</h1>
      <LogoutButton/>
    </>
  );
}

function MeetingRoomPage() {
  return <h1>Meeting Room</h1>;
}

function NotFound() {
  return <h1>404 - Page Not Found</h1>;
}

function App() {
  const { meetingCode } = useParams();

  return (
    <main>
      <nav>
        <Link to="/login">Login</Link>
        {"|"}
        <Link to="/register">Register</Link>
        {"|"}
        <Link to="/dashboard">Dashboard</Link>
        {"|"}
        <Link to="/meeting/convo123">MeetingRoom</Link>
        {"|"}
        <Link to="/ngh">anything</Link>
      </nav>

      <Routes>
        <Route
          path='/'
          element={<Navigate to="/login" replace />}
        />
        <Route
          path='/login'
          element={<LoginForm />}
        />
        <Route
          path='/register'
          element={<RegisterPage />}
        />
        <Route
          path='/dashboard'
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path='/meeting/:meetingCode'
          element={
            <ProtectedRoute>
              <MeetingRoomPage />
            </ProtectedRoute>
          }
        />
        <Route
          path='*'
          element={<NotFound />}
        />
      </Routes>
    </main>
  )
}

export default App
