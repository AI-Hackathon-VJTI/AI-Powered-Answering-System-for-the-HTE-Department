import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/AppLayout';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';
import { ProfilePage } from './pages/ProfilePage';
import { AboutPage } from './pages/AboutPage';

function Protected({ children }) { const { user } = useApp(); return user ? children : <Navigate to="/login" replace />; }
function AppRoutes() { return <Routes>
  <Route element={<AppLayout />}>
    <Route path="/" element={<Navigate to="/about" replace />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/chat" element={<Protected><ChatPage /></Protected>} />
    <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
  </Route>
  <Route path="/login" element={<AuthPage mode="login" />} />
  <Route path="/register" element={<AuthPage mode="register" />} />
  <Route path="*" element={<Navigate to="/about" replace />} />
</Routes> }
export function App() { return <AppProvider><BrowserRouter><AppRoutes /></BrowserRouter></AppProvider>; }
