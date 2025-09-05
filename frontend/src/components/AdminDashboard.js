import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { createAuthAxios } from '../App';
import { Users, UserPlus, Trash2, Settings, LogOut, MapPin, Activity, Package, CheckCircle } from 'lucide-react';
import L from 'leaflet';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const AdminDashboard = ({ user, token, onLogout, socket }) => {
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
    address: '',
    vehicle_type: ''
  });
  const [newDelivery, setNewDelivery] = useState({
    user_id: '',
    deliveryman_id: ''
  });

  const authAxios = createAuthAxios(token);

  useEffect(() => {
    fetchData();
    
    if (socket) {
      socket.on('location_update', handleLocationUpdate);
      socket.on('delivery_completed', handleDeliveryCompleted);
    }

    return () => {
      if (socket) {
        socket.off('location_update');
        socket.off('delivery_completed');
      }
    };
  }, [socket]);

  const fetchData = async () => {
    try {
      const [statsRes, usersRes, locationsRes, deliveriesRes] = await Promise.all([
        authAxios.get('/dashboard/stats'),
        authAxios.get('/users'),
        authAxios.get('/locations'),
        authAxios.get('/deliveries')
      ]);

      setStats(statsRes.data);
      setUsers(usersRes.data);
      setLocations(locationsRes.data);
      setDeliveries(deliveriesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLocationUpdate = (data) => {
    setLocations(prev => {
      const existingIndex = prev.findIndex(loc => loc.user_id === data.user_id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          latitude: data.latitude,
          longitude: data.longitude,
          updated_at: new Date().toISOString()
        };
        return updated;
      } else {
        return [...prev, {
          user_id: data.user_id,
          latitude: data.latitude,
          longitude: data.longitude,
          updated_at: new Date().toISOString()
        }];
      }
    });
  };

  const handleDeliveryCompleted = (data) => {
    // Refresh deliveries and locations
    fetchData();
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await authAxios.post('/users', newUser);
      setShowUserModal(false);
      setNewUser({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'user',
        address: '',
        vehicle_type: ''
      });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to create user');
    }
  };

  const deleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await authAxios.delete(`/users/${userId}`);
        fetchData();
      } catch (error) {
        alert(error.response?.data?.detail || 'Failed to delete user');
      }
    }
  };

  const createDelivery = async (e) => {
    e.preventDefault();
    try {
      await authAxios.post('/deliveries', newDelivery);
      setShowDeliveryModal(false);
      setNewDelivery({ user_id: '', deliveryman_id: '' });
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to create delivery');
    }
  };

  const getAvailableUsers = () => {
    const assignedUserIds = deliveries
      .filter(d => d.status === 'assigned' || d.status === 'in_progress')
      .map(d => d.user_id);
    return users.filter(u => u.role === 'user' && !assignedUserIds.includes(u.id));
  };

  const getAvailableDeliverymen = () => {
    const assignedDeliverymanIds = deliveries
      .filter(d => d.status === 'assigned' || d.status === 'in_progress')
      .map(d => d.deliveryman_id);
    return users.filter(u => u.role === 'deliveryman' && !assignedDeliverymanIds.includes(u.id));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <Settings className="h-8 w-8 text-indigo-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-gray-600">Welcome, {user.name}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="btn-secondary flex items-center px-4 py-2 text-white rounded-lg"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="stat-card">
            <div className="flex items-center">
              <Users className="h-12 w-12 text-blue-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_users || 0}</p>
              </div>
            </div>
          </div>
          
          <div className="stat-card">
            <div className="flex items-center">
              <Activity className="h-12 w-12 text-green-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Deliverymen</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total_deliverymen || 0}</p>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center">
              <Package className="h-12 w-12 text-yellow-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active Deliveries</p>
                <p className="text-2xl font-bold text-gray-900">{stats.active_deliveries || 0}</p>
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="flex items-center">
              <CheckCircle className="h-12 w-12 text-purple-500" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">{stats.completed_deliveries || 0}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Live Map */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-indigo-600" />
                Live Locations
              </h2>
            </div>
            <div className="h-96 rounded-lg overflow-hidden">
              <MapContainer
                center={[40.7128, -74.0060]}
                zoom={12}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="© OpenStreetMap contributors"
                />
                {locations.map((location) => {
                  const locationUser = users.find(u => u.id === location.user_id);
                  return (
                    <Marker
                      key={location.user_id}
                      position={[location.latitude, location.longitude]}
                    >
                      <Popup>
                        <div>
                          <p><strong>{locationUser?.name || 'Unknown'}</strong></p>
                          <p>Role: {locationUser?.role || 'Unknown'}</p>
                          <p>Last Updated: {new Date(location.updated_at).toLocaleTimeString()}</p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            </div>
          </div>

          {/* Management Panel */}
          <div className="space-y-6">
            {/* User Management */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">User Management</h2>
                <button
                  onClick={() => setShowUserModal(true)}
                  className="btn-primary flex items-center px-4 py-2 text-white rounded-lg"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add User
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {users.map((u) => (
                  <div key={u.id} className="flex justify-between items-center py-3 border-b border-gray-200 last:border-b-0">
                    <div>
                      <p className="font-medium text-gray-900">{u.name}</p>
                      <p className="text-sm text-gray-600">{u.email}</p>
                      <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full role-${u.role}`}>
                        {u.role}
                      </span>
                    </div>
                    <button
                      onClick={() => deleteUser(u.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Assignment */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">Assign Delivery</h2>
                <button
                  onClick={() => setShowDeliveryModal(true)}
                  className="btn-success flex items-center px-4 py-2 text-white rounded-lg"
                >
                  <Package className="h-4 w-4 mr-2" />
                  Create Delivery
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {deliveries.filter(d => d.status === 'assigned' || d.status === 'in_progress').map((delivery) => {
                  const deliveryUser = users.find(u => u.id === delivery.user_id);
                  const deliveryman = users.find(u => u.id === delivery.deliveryman_id);
                  return (
                    <div key={delivery.id} className="py-3 border-b border-gray-200 last:border-b-0">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">
                            {deliveryUser?.name} → {deliveryman?.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            Status: <span className="capitalize font-medium">{delivery.status}</span>
                          </p>
                          <p className="text-xs text-gray-500">
                            Assigned: {new Date(delivery.assigned_at).toLocaleString()}
                          </p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          delivery.status === 'assigned' ? 'status-pending' : 'status-online'
                        }`}>
                          {delivery.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add New User</h3>
            <form onSubmit={createUser} className="space-y-4">
              <input
                type="text"
                placeholder="Name"
                value={newUser.name}
                onChange={(e) => setNewUser({...newUser, name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={newUser.email}
                onChange={(e) => setNewUser({...newUser, email: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <input
                type="tel"
                placeholder="Phone"
                value={newUser.phone}
                onChange={(e) => setNewUser({...newUser, phone: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={newUser.password}
                onChange={(e) => setNewUser({...newUser, password: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({...newUser, role: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="user">User</option>
                <option value="deliveryman">Deliveryman</option>
              </select>
              {newUser.role === 'user' && (
                <input
                  type="text"
                  placeholder="Address (Optional)"
                  value={newUser.address}
                  onChange={(e) => setNewUser({...newUser, address: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              )}
              {newUser.role === 'deliveryman' && (
                <select
                  value={newUser.vehicle_type}
                  onChange={(e) => setNewUser({...newUser, vehicle_type: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Vehicle Type</option>
                  <option value="bike">Bike</option>
                  <option value="scooter">Scooter</option>
                  <option value="car">Car</option>
                  <option value="bicycle">Bicycle</option>
                </select>
              )}
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-4 py-2 text-white rounded-lg"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delivery Modal */}
      {showDeliveryModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Create Delivery</h3>
            <form onSubmit={createDelivery} className="space-y-4">
              <select
                value={newDelivery.user_id}
                onChange={(e) => setNewDelivery({...newDelivery, user_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">Select User</option>
                {getAvailableUsers().map(user => (
                  <option key={user.id} value={user.id}>{user.name} - {user.email}</option>
                ))}
              </select>
              <select
                value={newDelivery.deliveryman_id}
                onChange={(e) => setNewDelivery({...newDelivery, deliveryman_id: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">Select Deliveryman</option>
                {getAvailableDeliverymen().map(deliveryman => (
                  <option key={deliveryman.id} value={deliveryman.id}>{deliveryman.name} - {deliveryman.vehicle_type}</option>
                ))}
              </select>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowDeliveryModal(false)}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-success px-4 py-2 text-white rounded-lg"
                >
                  Create Delivery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;