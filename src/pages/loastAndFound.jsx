import React, { useState, useEffect } from 'react';
import { Search, Plus, X, MapPin, Calendar, AlertCircle, Home, Upload } from 'lucide-react';

const FIREBASE_URL = 'https://foundit-f301d-default-rtdb.asia-southeast1.firebasedatabase.app';

export default function LostAndFoundApp() {
  const [items, setItems] = useState([]);
  const [currentTab, setCurrentTab] = useState('home');
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'lost',
    location: '',
    date: '',
    contactInfo: '',
    imageUid: ''
  });

  const [uploading, setUploading] = useState(false);
  const [imageCache, setImageCache] = useState({});

  useEffect(() => {
    loadItems();
  }, []);

  const generateUid = () => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const loadItems = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${FIREBASE_URL}/items.json`);
      const data = await response.json();
      
      if (data) {
        const itemsArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        itemsArray.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setItems(itemsArray);
        
        itemsArray.forEach(item => {
          if (item.imageUid && !imageCache[item.imageUid]) {
            loadImage(item.imageUid);
          }
        });
      } else {
        setItems([]);
      }
    } catch (err) {
      setError('Failed to load items. Please try again.');
      console.error('Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadImage = async (uid) => {
    try {
      const response = await fetch(`${FIREBASE_URL}/images/${uid}.json`);
      const data = await response.json();
      if (data) {
        setImageCache(prev => ({ ...prev, [uid]: data.base64 }));
      }
    } catch (err) {
      console.error('Failed to load image:', err);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    setUploading(true);
    try {
      const base64 = await convertToBase64(file);
      const uid = generateUid();
      
      await fetch(`${FIREBASE_URL}/images/${uid}.json`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ base64 })
      });

      setFormData(prev => ({ ...prev, imageUid: uid }));
      setImageCache(prev => ({ ...prev, [uid]: base64 }));
    } catch (error) {
      alert('Failed to upload image. Please try again.');
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.description || !formData.location || !formData.date || !formData.contactInfo) {
      alert('Please fill in all required fields');
      return;
    }

    setLoading(true);
    const newItem = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      location: formData.location,
      date: formData.date,
      contactInfo: formData.contactInfo,
      imageUid: formData.imageUid,
      createdAt: new Date().toISOString()
    };

    try {
      const response = await fetch(`${FIREBASE_URL}/items.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(newItem)
      });

      if (response.ok) {
        await loadItems();
        setFormData({
          title: '',
          description: '',
          category: 'lost',
          location: '',
          date: '',
          contactInfo: '',
          imageUid: ''
        });
        setCurrentTab('home');
        alert('Item submitted successfully!');
      }
    } catch (error) {
      alert('Failed to save item. Please try again.');
      console.error('Submit error:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteItem = async (id, imageUid) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    setLoading(true);
    try {
      await fetch(`${FIREBASE_URL}/items/${id}.json`, {
        method: 'DELETE'
      });

      if (imageUid) {
        await fetch(`${FIREBASE_URL}/images/${imageUid}.json`, {
          method: 'DELETE'
        });
      }

      await loadItems();
      setSelectedItem(null);
    } catch (error) {
      alert('Failed to delete item.');
      console.error('Delete error:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter(item => {
    const matchesFilter = filter === 'all' || item.category === filter;
    const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 pb-20">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-indigo-600">Lost & Found</h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-center gap-2 text-red-700">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* Home Tab */}
        {currentTab === 'home' && (
          <>
            {/* Search and Filter */}
            <div className="bg-white rounded-lg shadow-md p-6 mb-8">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-3 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search items..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="flex gap-2">
                  {['all', 'lost', 'found'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setFilter(cat)}
                      className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                        filter === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Loading State */}
            {loading && !items.length && (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
                <p className="text-gray-500 mt-4">Loading items...</p>
              </div>
            )}

            {/* Items Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map(item => (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="bg-white rounded-lg shadow-md overflow-hidden cursor-pointer hover:shadow-xl transition-shadow"
                >
                  {item.imageUid && imageCache[item.imageUid] && (
                    <img
                      src={imageCache[item.imageUid]}
                      alt={item.title}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  {item.imageUid && !imageCache[item.imageUid] && (
                    <div className="w-full h-48 bg-gray-200 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-semibold text-gray-800">{item.title}</h3>
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          item.category === 'lost'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {item.category.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-gray-600 mb-3 line-clamp-2">{item.description}</p>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <MapPin size={16} />
                      <span>{item.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                      <Calendar size={16} />
                      <span>{item.date}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {!loading && filteredItems.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No items found. Report one using the Upload tab!</p>
              </div>
            )}
          </>
        )}

        {/* Upload Tab */}
        {currentTab === 'upload' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Report Item</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="lost">Lost</option>
                    <option value="found">Found</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Item Title *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="e.g., Black Wallet"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    rows="3"
                    placeholder="Describe the item..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Image (Max 5MB)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {uploading && <p className="text-sm text-gray-500 mt-2">Uploading image...</p>}
                  {formData.imageUid && imageCache[formData.imageUid] && (
                    <img 
                      src={imageCache[formData.imageUid]} 
                      alt="Preview" 
                      className="mt-2 h-32 rounded-lg object-cover" 
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Location *
                  </label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Where was it lost/found?"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date *
                  </label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Information *
                  </label>
                  <input
                    type="text"
                    value={formData.contactInfo}
                    onChange={(e) => setFormData(prev => ({ ...prev, contactInfo: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Email or phone number"
                  />
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={uploading || loading}
                  className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition-colors font-medium disabled:bg-gray-400"
                >
                  {loading ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Item Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-800">{selectedItem.title}</h2>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              {selectedItem.imageUid && imageCache[selectedItem.imageUid] && (
                <img
                  src={imageCache[selectedItem.imageUid]}
                  alt={selectedItem.title}
                  className="w-full rounded-lg mb-4 max-h-96 object-cover"
                />
              )}

              <div className="mb-4">
                <span
                  className={`px-4 py-2 rounded-full text-sm font-medium ${
                    selectedItem.category === 'lost'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {selectedItem.category.toUpperCase()}
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-700 mb-1">Description</h3>
                  <p className="text-gray-600">{selectedItem.description}</p>
                </div>

                <div className="flex items-center gap-2 text-gray-700">
                  <MapPin size={20} className="text-indigo-600" />
                  <span><strong>Location:</strong> {selectedItem.location}</span>
                </div>

                <div className="flex items-center gap-2 text-gray-700">
                  <Calendar size={20} className="text-indigo-600" />
                  <span><strong>Date:</strong> {selectedItem.date}</span>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-700 mb-1">Contact Information</h3>
                  <p className="text-gray-600">{selectedItem.contactInfo}</p>
                </div>

                <button
                  onClick={() => deleteItem(selectedItem.id, selectedItem.imageUid)}
                  disabled={loading}
                  className="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 transition-colors font-medium mt-4 disabled:bg-gray-400"
                >
                  {loading ? 'Deleting...' : 'Delete Item'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex justify-around items-center">
            <button
              onClick={() => setCurrentTab('home')}
              className={`flex flex-col items-center gap-1 py-3 px-6 transition-colors ${
                currentTab === 'home'
                  ? 'text-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Home size={24} />
              <span className="text-sm font-medium">Home</span>
            </button>
            <button
              onClick={() => setCurrentTab('upload')}
              className={`flex flex-col items-center gap-1 py-3 px-6 transition-colors ${
                currentTab === 'upload'
                  ? 'text-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Upload size={24} />
              <span className="text-sm font-medium">Upload</span>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}