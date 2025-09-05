import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import io from 'socket.io-client';
import './App.css';

// Components
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import UserDashboard from './components/UserDashboard';
import DeliverymanDashboard from './components/DeliverymanDashboard';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance with auth header
const createAuthAxios = (token) => {
  return axios.create({
    baseURL: API,
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
};

// Socket connection
let socket = null;

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    if (token) {
      fetchUserData();
    } else {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // Initialize socket connection when user is logged in
    if (user && token) {
      socket = io(BACKEND_URL, {
        auth: {
          token
        }
      });

      socket.on('connect', () => {
        console.log('Connected to server');
        socket.emit('join_room', { room: `user_${user.id}` });
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from server');
      });

      // Cleanup on component unmount
      return () => {
        if (socket) {
          socket.disconnect();
          socket = null;
        }
      };
    }
  }, [user, token]);

  const fetchUserData = async () => {
    try {
      const authAxios = createAuthAxios(token);
      const response = await authAxios.get('/me');
      setUser(response.data);
    } catch (error) {
      console.error('Failed to fetch user data:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('token', authToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <Router>
      <div className="App min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <Routes>
          <Route 
            path="/login" 
            element={
              !user ? (
                <Login onLogin={login} />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          <Route 
            path="/" 
            element={
              user ? (
                user.role === 'admin' ? (
                  <AdminDashboard 
                    user={user} 
                    token={token} 
                    onLogout={logout}
                    socket={socket}
                  />
                ) : user.role === 'user' ? (
                  <UserDashboard 
                    user={user} 
                    token={token} 
                    onLogout={logout}
                    socket={socket}
                  />
                ) : user.role === 'deliveryman' ? (
                  <DeliverymanDashboard 
                    user={user} 
                    token={token} 
                    onLogout={logout}
                    socket={socket}
                  />
                ) : (
                  <div className="text-center p-8">
                    <h1 className="text-2xl font-bold text-red-600">Invalid Role</h1>
                  </div>
                )
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
        </Routes>
      </div>
    </Router>
  );
}

export { socket, createAuthAxios, API };
export default App;