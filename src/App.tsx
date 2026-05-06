import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import RepoDetail from './pages/RepoDetail.tsx';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  // Initialize state from localStorage
  const [token, setToken] = useState<string | null>(localStorage.getItem('vh_token'));
  const [userData, setUserData] = useState<any>(() => {
    const saved = localStorage.getItem('vh_user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleLoginSuccess = (newToken: string, user: any) => {
    setToken(newToken);
    setUserData(user);
    localStorage.setItem('vh_token', newToken);
    localStorage.setItem('vh_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setToken(null);
    setUserData(null);
    localStorage.removeItem('vh_token');
    localStorage.removeItem('vh_user');
  };

  const updateUser = (newData: any) => {
    setUserData((prev: any) => {
      const updated = { ...prev, ...newData };
      localStorage.setItem('vh_user', JSON.stringify(updated));
      return updated;
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[#020617]">
        <span className="text-blue-500 text-6xl font-black italic animate-pulse">VH</span>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Auth Route */}
        <Route 
          path="/" 
          element={!token ? <AuthPage onLoginSuccess={handleLoginSuccess} /> : <Navigate to="/dashboard" />} 
        />
        
        {/* Dashboard Route */}
        <Route 
          path="/dashboard" 
          element={token ? <Dashboard user={userData} token={token} onLogout={handleLogout} /> : <Navigate to="/" />} 
        />
        
        {/* Profile Route */}
        <Route 
          path="/profile" 
          element={token ? <Profile user={userData} token={token} onUpdateUser={updateUser} /> : <Navigate to="/" />} 
        />

        {/* Repository Detail Route - THIS IS THE NEW LINE */}
        <Route 
          path="/repo/:id" 
          element={token ? <RepoDetail user={userData} token={token} /> : <Navigate to="/" />} 
        />
      </Routes>
    </Router>
  );
};

export default App;