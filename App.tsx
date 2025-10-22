import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { ScannedOrder, User } from './types';
import { analyzeReceipt } from './services/geminiService';
import CameraCapture from './components/CameraCapture';
import ResultDisplay from './components/ResultDisplay';
import CameraIcon from './components/icons/CameraIcon';
import SpinnerIcon from './components/icons/SpinnerIcon';
import ScanOptionsDialog from './components/ScanOptionsDialog';
import LoginScreen from './components/LoginScreen';
import SubscriptionScreen from './components/SubscriptionScreen';
import ConfirmationDialog from './components/ConfirmationDialog';
import LogOutIcon from './components/icons/LogOutIcon';

const App: React.FC = () => {
  const [authState, setAuthState] = useState<{
    isLoggedIn: boolean;
    isSubscribed: boolean;
    isLoading: boolean;
    currentUser: User | null;
  }>({ isLoggedIn: false, isSubscribed: false, isLoading: true, currentUser: null });
  const [showCamera, setShowCamera] = useState<boolean>(false);
  const [showScanOptions, setShowScanOptions] = useState<boolean>(false);
  const [scannedOrders, setScannedOrders] = useState<ScannedOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [orderToDelete, setOrderToDelete] = useState<ScannedOrder | null>(null);

  useEffect(() => {
    try {
      const currentUserPhone = localStorage.getItem('deliveryAppCurrentUserPhone');
      if (currentUserPhone) {
        const usersJSON = localStorage.getItem('deliveryAppUsers');
        const users: User[] = usersJSON ? JSON.parse(usersJSON) : [];
        const currentUser = users.find(u => u.phone === currentUserPhone);

        if (currentUser) {
          const subscriptionsJSON = localStorage.getItem('deliveryAppSubscriptions');
          const subscriptions: { [phone: string]: { expiry: number } } = subscriptionsJSON ? JSON.parse(subscriptionsJSON) : {};
          const userSubscription = subscriptions[currentUser.phone];

          if (userSubscription && new Date().getTime() < userSubscription.expiry) {
            setAuthState({ isLoggedIn: true, isSubscribed: true, isLoading: false, currentUser });
          } else {
            setAuthState({ isLoggedIn: true, isSubscribed: false, isLoading: false, currentUser });
          }
        } else {
          localStorage.removeItem('deliveryAppCurrentUserPhone');
          setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false, currentUser: null });
        }
      } else {
        setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false, currentUser: null });
      }
    } catch (e) {
      console.error("Failed to load auth state from localStorage", e);
      setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false, currentUser: null });
    }
  }, []);
  
  useEffect(() => {
    if (!authState.currentUser) return;
    try {
      const storedOrders = localStorage.getItem(`scannedOrders_${authState.currentUser.phone}`);
      if (storedOrders) {
        setScannedOrders(JSON.parse(storedOrders));
      } else {
        setScannedOrders([]);
      }
    } catch (e) {
      console.error("Failed to load orders from localStorage", e);
    }
  }, [authState.currentUser]);

  useEffect(() => {
    if (!authState.currentUser) return;
    try {
      localStorage.setItem(`scannedOrders_${authState.currentUser.phone}`, JSON.stringify(scannedOrders));
    } catch (e) {
      console.error("Failed to save orders to localStorage", e);
    }
  }, [scannedOrders, authState.currentUser]);

  const handleLoginSuccess = (user: User) => {
    localStorage.setItem('deliveryAppCurrentUserPhone', user.phone);
    const subscriptionsJSON = localStorage.getItem('deliveryAppSubscriptions');
    const subscriptions = subscriptionsJSON ? JSON.parse(subscriptionsJSON) : {};
    const userSubscription = subscriptions[user.phone];

    if (userSubscription && new Date().getTime() < userSubscription.expiry) {
      setAuthState({ isLoggedIn: true, isSubscribed: true, isLoading: false, currentUser: user });
    } else {
      setAuthState({ isLoggedIn: true, isSubscribed: false, isLoading: false, currentUser: user });
    }
  };

  const handleSubscriptionSuccess = () => {
    if (!authState.currentUser) return;

    const subscriptionsJSON = localStorage.getItem('deliveryAppSubscriptions');
    const subscriptions = subscriptionsJSON ? JSON.parse(subscriptionsJSON) : {};

    const weekFromNow = new Date().getTime() + 7 * 24 * 60 * 60 * 1000;
    subscriptions[authState.currentUser.phone] = { expiry: weekFromNow };

    localStorage.setItem('deliveryAppSubscriptions', JSON.stringify(subscriptions));
    setAuthState(prev => ({ ...prev, isSubscribed: true }));
  };
  
  const handleLogout = () => {
    localStorage.removeItem('deliveryAppCurrentUserPhone');
    setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false, currentUser: null });
    setScannedOrders([]);
  };


  const handleCapture = useCallback(async (imageData: string) => {
    setShowCamera(false);
    setIsLoading(true);
    setError(null);
    try {
      const details = await analyzeReceipt(imageData);
      const newOrder: ScannedOrder = {
        ...details,
        id: new Date().toISOString(),
        image: `data:image/jpeg;base64,${imageData}`,
      };
      setScannedOrders(prevOrders => [newOrder, ...prevOrders]);
    } catch (err: any) {
      setError(err.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  const handleStartScan = () => {
    setError(null);
    setShowScanOptions(true);
  }
  
  const handleSelectCamera = () => {
    setShowScanOptions(false);
    setShowCamera(true);
  };

  const handleSelectUpload = () => {
    setShowScanOptions(false);
    fileInputRef.current?.click();
  };
  
  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        const base64Data = result.split(',')[1];
        handleCapture(base64Data);
      } else {
        setError("فشل في قراءة ملف الصورة.");
      }
    };
    reader.onerror = () => {
        setError("خطأ أثناء قراءة الملف.");
    };
    reader.readAsDataURL(file);

    event.target.value = '';
  };

  const handleDeleteRequest = (order: ScannedOrder) => {
    setOrderToDelete(order);
  };

  const handleConfirmDelete = () => {
    if (orderToDelete) {
      setScannedOrders(prevOrders => prevOrders.filter(o => o.id !== orderToDelete.id));
      setOrderToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setOrderToDelete(null);
  };

  if (authState.isLoading) {
    return (
        <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
            <SpinnerIcon className="w-16 h-16 animate-spin text-blue-400" />
        </div>
    );
  }

  if (!authState.isLoggedIn) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  if (!authState.isSubscribed) {
    return <SubscriptionScreen onSubscriptionSuccess={handleSubscriptionSuccess} currentUser={authState.currentUser} />;
  }


  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-4" dir="rtl">
      <ConfirmationDialog
        isOpen={!!orderToDelete}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        message={`هل أنت متأكد أنك تريد حذف وصل الزبون "${orderToDelete?.customerName}"؟ لا يمكن التراجع عن هذا الإجراء.`}
      />
      
      <ScanOptionsDialog 
        isOpen={showScanOptions}
        onCamera={handleSelectCamera}
        onUpload={handleSelectUpload}
        onCancel={() => setShowScanOptions(false)}
      />

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        className="hidden"
        accept="image/*"
      />

      {showCamera && (
        <CameraCapture 
          onCapture={handleCapture} 
          onClose={() => setShowCamera(false)} 
        />
      )}
      
      <header className="w-full max-w-md text-center py-6 sticky top-0 bg-gray-900 z-10">
        <div className="relative">
          <h1 className="text-4xl font-bold text-blue-400">إدارة وصولات التوصيل</h1>
          <p className="text-gray-400 mt-2">مرحباً, {authState.currentUser?.name}!</p>
          <button 
            onClick={handleLogout} 
            aria-label="تسجيل الخروج" 
            className="absolute top-1/2 left-0 -translate-y-1/2 text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors"
          >
              <LogOutIcon className="w-7 h-7" />
          </button>
        </div>
      </header>

      <main className="flex-grow flex flex-col items-center w-full max-w-md space-y-6 pb-24">
        {isLoading && (
            <div className="flex flex-col items-center justify-center text-center p-8 bg-gray-800 rounded-lg">
                <SpinnerIcon className="w-16 h-16 animate-spin text-blue-400" />
                <p className="mt-4 text-lg">جاري تحليل الصورة...</p>
            </div>
        )}

        {error && (
          <div className="w-full bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center" role="alert">
            <strong className="font-bold">خطأ! </strong>
            <span className="block sm:inline">{error}</span>
          </div>
        )}
        
        {scannedOrders.length > 0 ? (
          <div className="w-full space-y-6">
            {scannedOrders.map(order => (
              <ResultDisplay key={order.id} details={order} onDelete={() => handleDeleteRequest(order)} />
            ))}
          </div>
        ) : (
          !isLoading && (
            <div className="text-center text-gray-500 mt-20">
              <p className="text-xl">لا توجد وصولات ممسوحة بعد.</p>
              <p>اضغط على "امسح وصل جديد" للبدء.</p>
            </div>
          )
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gray-900 bg-opacity-80 backdrop-blur-sm z-10 flex justify-center">
        <button 
            onClick={handleStartScan}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-8 rounded-full flex items-center space-x-3 rtl:space-x-reverse transition-transform transform hover:scale-105 shadow-lg"
        >
            <CameraIcon className="w-8 h-8"/>
            <span className="text-xl">امسح وصل جديد</span>
        </button>
      </div>

    </div>
  );
};

export default App;
