import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { createAuthAxios } from '../App';
import { Truck, LogOut, MapPin, Navigation, Package, CheckCircle, User, Clock } from 'lucide-react';
import L from 'leaflet';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const DeliverymanDashboard = ({ user, token, onLogout, socket }) => {
  const [locations, setLocations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [distance, setDistance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locationSharing, setLocationSharing] = useState(false);

  const authAxios = createAuthAxios(token);

  useEffect(() => {
    fetchData();
    startLocationSharing();
    
    if (socket) {
      socket.on('location_update', handleLocationUpdate);
      socket.on('delivery_completed', handleDeliveryCompleted);
    }

    return () => {
      if (socket) {
        socket.off('location_update');
        socket.off('delivery_completed');
      }
      stopLocationSharing();
    };
  }, [socket]);

  const fetchData = async () => {
    try {
      const [locationsRes, deliveriesRes] = await Promise.all([
        authAxios.get('/locations'),
        authAxios.get('/deliveries')
      ]);

      setLocations(locationsRes.data);
      setDeliveries(deliveriesRes.data);
      
      // Find user location for active delivery
      const activeDelivery = deliveriesRes.data.find(d => 
        d.deliveryman_id === user.id && (d.status === 'assigned' || d.status === 'in_progress')
      );
      
      if (activeDelivery) {
        const userLoc = locationsRes.data.find(loc => loc.user_id === activeDelivery.user_id);
        setUserLocation(userLoc);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const startLocationSharing = () => {
    if (navigator.geolocation && !locationSharing) {
      setLocationSharing(true);
      
      // Get initial location
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setCurrentLocation(location);
          updateLocationOnServer(location);
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );

      // Watch for location changes
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          };
          setCurrentLocation(location);
          updateLocationOnServer(location);
        },
        (error) => {
          console.error('Error watching location:', error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000
        }
      );

      // Store watchId for cleanup
      window.deliverymanLocationWatchId = watchId;
    }
  };

  const stopLocationSharing = () => {
    if (window.deliverymanLocationWatchId) {
      navigator.geolocation.clearWatch(window.deliverymanLocationWatchId);
      window.deliverymanLocationWatchId = null;
      setLocationSharing(false);
    }
  };

  const updateLocationOnServer = async (location) => {
    try {
      await authAxios.post('/locations', location);
    } catch (error) {
      console.error('Failed to update location:', error);
    }
  };

  const handleLocationUpdate = (data) => {
    // Update user location if it's for our assigned user
    const activeDelivery = deliveries.find(d => 
      d.deliveryman_id === user.id && (d.status === 'assigned' || d.status === 'in_progress')
    );
    
    if (activeDelivery && data.user_id === activeDelivery.user_id) {
      const newLocation = {
        user_id: data.user_id,
        latitude: data.latitude,
        longitude: data.longitude,
        updated_at: new Date().toISOString()
      };
      setUserLocation(newLocation);
      
      // Calculate distance
      if (currentLocation) {
        const dist = calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          data.latitude,
          data.longitude
        );
        setDistance(dist);
      }
    }
  };

  const handleDeliveryCompleted = (data) => {
    const activeDelivery = deliveries.find(d => 
      d.deliveryman_id === user.id && (d.status === 'assigned' || d.status === 'in_progress')
    );
    
    if (activeDelivery && data.delivery_id === activeDelivery.id) {
      // Refresh data
      fetchData();
      setUserLocation(null);
      setDistance(null);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const completeDelivery = async () => {
    const activeDelivery = deliveries.find(d => 
      d.deliveryman_id === user.id && (d.status === 'assigned' || d.status === 'in_progress')
    );
    
    if (activeDelivery && window.confirm('Mark delivery as completed?')) {
      try {
        await authAxios.put(`/deliveries/${activeDelivery.id}/complete`);
        setUserLocation(null);
        setDistance(null);
        alert('Delivery completed successfully!');
        fetchData();
      } catch (error) {
        alert(error.response?.data?.detail || 'Failed to complete delivery');
      }
    }
  };

  const activeDelivery = deliveries.find(d => 
    d.deliveryman_id === user.id && (d.status === 'assigned' || d.status === 'in_progress')
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <Truck className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Deliveryman Dashboard</h1>
                <p className="text-gray-600">Welcome, {user.name}</p>
                {user.vehicle_type && (
                  <p className="text-sm text-gray-500">Vehicle: {user.vehicle_type}</p>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-2 ${locationSharing ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-sm text-gray-600">
                  {locationSharing ? 'Location Sharing On' : 'Location Sharing Off'}
                </span>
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
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeDelivery ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Map */}
            <div className="lg:col-span-2">
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold text-gray-900 flex items-center">
                    <MapPin className="h-5 w-5 mr-2 text-green-600" />
                    Navigate to Customer
                  </h2>
                  {distance && (
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      distance <= 1 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {distance.toFixed(2)} km away
                    </div>
                  )}
                </div>
                <div className="h-96 rounded-lg overflow-hidden">
                  <MapContainer
                    center={currentLocation ? [currentLocation.latitude, currentLocation.longitude] : [40.7128, -74.0060]}
                    zoom={13}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution="© OpenStreetMap contributors"
                    />
                    
                    {/* Deliveryman location (you) */}
                    {currentLocation && (
                      <Marker position={[currentLocation.latitude, currentLocation.longitude]}>
                        <Popup>
                          <div>
                            <p><strong>Your Location</strong></p>
                            <p>You are here</p>
                          </div>
                        </Popup>
                      </Marker>
                    )}
                    
                    {/* Customer location */}
                    {userLocation && (
                      <Marker position={[userLocation.latitude, userLocation.longitude]}>
                        <Popup>
                          <div>
                            <p><strong>Customer Location</strong></p>
                            <p>Deliver here</p>
                            <p>Last updated: {new Date(userLocation.updated_at).toLocaleTimeString()}</p>
                          </div>
                        </Popup>
                      </Marker>
                    )}
                    
                    {/* Distance line */}
                    {currentLocation && userLocation && (
                      <Polyline
                        positions={[
                          [currentLocation.latitude, currentLocation.longitude],
                          [userLocation.latitude, userLocation.longitude]
                        ]}
                        color={distance && distance <= 1 ? '#10b981' : '#ef4444'}
                        weight={3}
                        opacity={0.7}
                      />
                    )}
                  </MapContainer>
                </div>
              </div>
            </div>

            {/* Delivery Info */}
            <div className="space-y-6">
              {/* Delivery Status */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <Package className="h-5 w-5 mr-2 text-green-600" />
                  Current Delivery
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                      activeDelivery.status === 'assigned' ? 'status-pending' : 'status-online'
                    }`}>
                      {activeDelivery.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Assigned:</span>
                    <span className="text-gray-900 font-medium">
                      {new Date(activeDelivery.assigned_at).toLocaleString()}
                    </span>
                  </div>
                  {distance && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Distance:</span>
                      <span className={`font-medium ${distance <= 1 ? 'text-green-600' : 'text-red-600'}`}>
                        {distance.toFixed(2)} km
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Delivery Actions */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Actions</h3>
                <div className="space-y-3">
                  {distance && distance <= 1 && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                      <p className="text-sm text-green-800 flex items-center">
                        <Navigation className="h-4 w-4 mr-2" />
                        You're close to customer! (≤ 1km)
                      </p>
                    </div>
                  )}
                  
                  <button
                    onClick={completeDelivery}
                    className="btn-success w-full py-3 px-4 text-white rounded-lg flex items-center justify-center"
                  >
                    <CheckCircle className="h-5 w-5 mr-2" />
                    Complete Delivery
                  </button>
                  
                  <p className="text-xs text-gray-500 text-center">
                    Click "Complete Delivery" when you've successfully delivered the package
                  </p>
                </div>
              </div>

              {/* Location Sharing */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Location Sharing</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">Status:</span>
                    <div className="flex items-center">
                      <div className={`w-2 h-2 rounded-full mr-2 ${locationSharing ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <span className={`text-sm font-medium ${locationSharing ? 'text-green-600' : 'text-red-600'}`}>
                        {locationSharing ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                  
                  {currentLocation && (
                    <div className="text-xs text-gray-500">
                      <p>Lat: {currentLocation.latitude.toFixed(6)}</p>
                      <p>Lng: {currentLocation.longitude.toFixed(6)}</p>
                    </div>
                  )}
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={startLocationSharing}
                      disabled={locationSharing}
                      className="btn-success flex-1 py-2 px-3 text-white rounded-lg text-sm disabled:opacity-50"
                    >
                      Start Sharing
                    </button>
                    <button
                      onClick={stopLocationSharing}
                      disabled={!locationSharing}
                      className="btn-danger flex-1 py-2 px-3 text-white rounded-lg text-sm disabled:opacity-50"
                    >
                      Stop Sharing
                    </button>
                  </div>
                </div>
              </div>

              {/* Performance Stats */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <Clock className="h-5 w-5 mr-2 text-green-600" />
                  Your Stats
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Deliveries:</span>
                    <span className="text-gray-900 font-medium">
                      {deliveries.filter(d => d.status === 'completed').length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Active Delivery:</span>
                    <span className="text-gray-900 font-medium">
                      {deliveries.filter(d => d.status === 'assigned' || d.status === 'in_progress').length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle:</span>
                    <span className="text-gray-900 font-medium capitalize">
                      {user.vehicle_type || 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* No Active Delivery */
          <div className="text-center py-12">
            <div className="max-w-md mx-auto">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">No Active Delivery</h2>
              <p className="text-gray-600 mb-6">
                You don't have any active deliveries at the moment. Wait for an admin to assign you a delivery.
              </p>
              <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Recent Deliveries</h3>
                {deliveries.filter(d => d.status === 'completed').length > 0 ? (
                  <div className="space-y-2">
                    {deliveries
                      .filter(d => d.status === 'completed')
                      .slice(0, 3)
                      .map(delivery => (
                        <div key={delivery.id} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-b-0">
                          <span className="text-sm text-gray-600">
                            Completed: {new Date(delivery.completed_at).toLocaleDateString()}
                          </span>
                          <span className="status-online px-2 py-1 text-xs font-semibold rounded-full">
                            Delivered
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No previous deliveries</p>
                )}
              </div>
              
              {/* Make sure location sharing is on */}
              <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-center">
                  <Navigation className="h-5 w-5 text-yellow-600 mr-2" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-yellow-800">Keep Location Sharing On</p>
                    <p className="text-xs text-yellow-700">
                      Make sure your location sharing is active so customers can track you when assigned.
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex space-x-2">
                  <button
                    onClick={startLocationSharing}
                    disabled={locationSharing}
                    className="btn-success flex-1 py-2 px-3 text-white rounded-lg text-sm disabled:opacity-50"
                  >
                    {locationSharing ? 'Location Active' : 'Start Location'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliverymanDashboard;