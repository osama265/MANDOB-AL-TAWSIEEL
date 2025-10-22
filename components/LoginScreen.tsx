
import React, { useState } from 'react';
import UserIcon from './icons/UserIcon';
import PhoneIcon from './icons/PhoneIcon';
import LockIcon from './icons/LockIcon';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !password) {
      setError('يرجى ملء جميع الحقول للمتابعة.');
      return;
    }
    setError('');
    // In a real app, you would verify credentials with a backend server.
    // Here, we'll just simulate a successful login.
    onLoginSuccess();
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        <header className="text-center mb-8">
            <h1 className="text-4xl font-bold text-blue-400">تسجيل دخول المندوب</h1>
            <p className="text-gray-400 mt-2">أدخل بياناتك للوصول إلى لوحة التحكم</p>
        </header>
        <main>
          <form 
            onSubmit={handleLogin} 
            className="bg-gray-800 p-8 rounded-xl shadow-lg space-y-6"
          >
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <UserIcon className="w-5 h-5" />
              </span>
              <input
                type="text"
                placeholder="اسم المندوب"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-gray-700 text-white placeholder-gray-500 border border-gray-600 rounded-lg py-3 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <PhoneIcon className="w-5 h-5" />
              </span>
              <input
                type="tel"
                placeholder="رقم الهاتف"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-gray-700 text-white placeholder-gray-500 border border-gray-600 rounded-lg py-3 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <LockIcon className="w-5 h-5" />
              </span>
              <input
                type="password"
                placeholder="الرمز السري"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-700 text-white placeholder-gray-500 border border-gray-600 rounded-lg py-3 px-4 pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {error && <p className="text-red-400 text-sm text-center">{error}</p>}

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-transform transform hover:scale-105 shadow-lg"
            >
              تسجيل الدخول
            </button>
          </form>
        </main>
      </div>
    </div>
  );
};

export default LoginScreen;
