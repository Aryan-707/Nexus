import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import store from './redux/store';
import AuthPage from './pages/auth/AuthPage';
import HomePage from './pages/home/HomePage';
import ChatPage from './pages/chat/ChatPage';
import StoriesPage from './pages/stories/StoriesPage';
import './App.css';

const Navbar = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/auth');
  };

  return (
    <nav className="navbar" id="main-navbar">
      <Link to="/home" className="navbar-brand">Nexus</Link>
      <div className="navbar-links">
        <Link to="/home" id="nav-home">Home</Link>
        <Link to="/chat" id="nav-chat">Messages</Link>
        <Link to="/stories" id="nav-stories">Stories</Link>
      </div>
      <div className="navbar-user">
        <span className="navbar-username">@{user.username || '—'}</span>
        <button id="logout-btn" onClick={logout}>Logout</button>
      </div>
    </nav>
  );
};

const ProtectedLayout = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/auth" replace />;
  return (
    <>
      <Navbar />
      {children}
    </>
  );
};

function App() {
  return (
    <Provider store={store}>
      <Router>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/home" element={<ProtectedLayout><HomePage /></ProtectedLayout>} />
          <Route path="/chat" element={<ProtectedLayout><ChatPage /></ProtectedLayout>} />
          <Route path="/stories" element={<ProtectedLayout><StoriesPage /></ProtectedLayout>} />
          <Route path="*" element={<Navigate to="/auth" replace />} />
        </Routes>
      </Router>
    </Provider>
  );
}

export default App;
