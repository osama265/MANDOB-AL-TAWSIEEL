
import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { ScannedOrder } from './types';
import { analyzeReceipt } from './services/geminiService';
import CameraCapture from './components/CameraCapture';
import ResultDisplay from './components/ResultDisplay';
import CameraIcon from './components/icons/CameraIcon';
import SpinnerIcon from './components/icons/SpinnerIcon';
import ScanOptionsDialog from './components/ScanOptionsDialog';
import LoginScreen from './components/LoginScreen';
import SubscriptionScreen from './components/SubscriptionScreen';

const App: React.FC = () => {
  const [authState, setAuthState] = useState({ isLoggedIn: false, isSubscribed: false, isLoading: true });
  const [showCamera, setShowCamera] = useState<boolean>(false);
  const [showScanOptions, setShowScanOptions] = useState<boolean>(false);
  const [scannedOrders, setScannedOrders] = useState<ScannedOrder[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const storedAuth = localStorage.getItem('deliveryAppAuth');
      if (storedAuth) {
        const { isLoggedIn, isSubscribed, expiry } = JSON.parse(storedAuth);
        if (isLoggedIn && isSubscribed && new Date().getTime() < expiry) {
          setAuthState({ isLoggedIn: true, isSubscribed: true, isLoading: false });
        } else if (isLoggedIn) {
          setAuthState({ isLoggedIn: true, isSubscribed: false, isLoading: false });
        } else {
           setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false });
        }
      } else {
         setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false });
      }
    } catch (e) {
      console.error("Failed to load auth state from localStorage", e);
      setAuthState({ isLoggedIn: false, isSubscribed: false, isLoading: false });
    }
  }, []);
  
  useEffect(() => {
    if (!authState.isLoggedIn || !authState.isSubscribed) return;
    try {
      const storedOrders = localStorage.getItem('scannedOrders');
      if (storedOrders) {
        setScannedOrders(JSON.parse(storedOrders));
      }
    } catch (e) {
      console.error("Failed to load orders from localStorage", e);
    }
  }, [authState.isLoggedIn, authState.isSubscribed]);

  useEffect(() => {
    if (!authState.isLoggedIn || !authState.isSubscribed) return;
    try {
      localStorage.setItem('scannedOrders', JSON.stringify(scannedOrders));
    } catch (e) {
      console.error("Failed to save orders to localStorage", e);
    }
  }, [scannedOrders, authState.isLoggedIn, authState.isSubscribed]);

  const handleLoginSuccess = () => {
    const authData = { isLoggedIn: true, isSubscribed: false, expiry: null };
    localStorage.setItem('deliveryAppAuth', JSON.stringify(authData));
    setAuthState({ isLoggedIn: true, isSubscribed: false, isLoading: false });
  };

  const handleSubscriptionSuccess = () => {
    const weekFromNow = new Date().getTime() + 7 * 24 * 60 * 60 * 1000;
    const authData = { isLoggedIn: true, isSubscribed: true, expiry: weekFromNow };
    localStorage.setItem('deliveryAppAuth', JSON.stringify(authData));
    setAuthState({ isLoggedIn: true, isSubscribed: true, isLoading: false });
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
    return <SubscriptionScreen onSubscriptionSuccess={handleSubscriptionSuccess} />;
  }


  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-4" dir="rtl">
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
        <h1 className="text-4xl font-bold text-blue-400">إدارة وصولات التوصيل</h1>
        <p className="text-gray-400 mt-2">امسح، أدر، وتواصل مع زبائنك بسهولة</p>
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
              <ResultDisplay key={order.id} details={order} />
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
