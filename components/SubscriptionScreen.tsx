import React, { useState, useRef } from 'react';
import { analyzePaymentScreenshot } from '../services/geminiService';
import UploadIcon from './icons/UploadIcon';
import SpinnerIcon from './icons/SpinnerIcon';
import type { User } from '../types';

interface SubscriptionScreenProps {
  onSubscriptionSuccess: () => void;
  currentUser: User | null;
}

const ZAIN_CASH_NUMBER = "07700895638";
const SUBSCRIPTION_AMOUNT = "5,000";

const SubscriptionScreen: React.FC<SubscriptionScreenProps> = ({ onSubscriptionSuccess, currentUser }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    setError('');
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!currentUser) {
      setError("خطأ: لم يتم التعرف على المستخدم الحالي. يرجى تسجيل الدخول مرة أخرى.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError('');

    const reader = new FileReader();
    reader.onload = async (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        const base64Data = result.split(',')[1];
        try {
          const verificationResult = await analyzePaymentScreenshot(base64Data);

          // 1. Check if transactionId was extracted
          if (!verificationResult.transactionId || verificationResult.transactionId.trim() === '') {
            setError("لم يتم العثور على رقم عملية مميز في الوصل. يرجى التأكد من أن الوصل واضح ويحتوي على رقم مرجعي للعملية.");
            setIsLoading(false);
            return;
          }

          const storageKey = `usedTransactionIds_${currentUser.phone}`;
          // 2. Check for reuse
          const storedIdsJSON = localStorage.getItem(storageKey);
          const usedTransactionIds: string[] = storedIdsJSON ? JSON.parse(storedIdsJSON) : [];

          if (usedTransactionIds.includes(verificationResult.transactionId)) {
            setError("هذا الوصل تم استخدامه مسبقًا لتفعيل اشتراك. يرجى استخدام وصل لعملية دفع جديدة.");
            setIsLoading(false);
            return;
          }

          // 3. Proceed with other checks
          if (verificationResult.isRecipientCorrect && verificationResult.isAmountCorrect && verificationResult.isDateCorrect && verificationResult.isStatusSuccess) {
            const newUsedIds = [...usedTransactionIds, verificationResult.transactionId];
            localStorage.setItem(storageKey, JSON.stringify(newUsedIds));
            onSubscriptionSuccess();
          } else {
            const errorMessage = verificationResult.failureReason || "فشل التحقق من الدفع. يرجى مراجعة بيانات الوصل والتأكد من أنه وصل لعملية ناجحة.";
            setError(errorMessage);
          }
        } catch (err: any) {
          setError(err.message || "حدث خطأ غير متوقع.");
        } finally {
          setIsLoading(false);
        }
      } else {
        setError("فشل في قراءة ملف الصورة.");
        setIsLoading(false);
      }
    };
    reader.onerror = () => {
        setError("خطأ أثناء قراءة الملف.");
        setIsLoading(false);
    };
    reader.readAsDataURL(file);

    // Reset file input value to allow re-uploading the same file
    event.target.value = '';
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4" dir="rtl">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        className="hidden"
        accept="image/*"
      />
      <div className="w-full max-w-lg bg-gray-800 p-8 rounded-xl shadow-lg text-center">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-blue-400">تفعيل الاشتراك</h1>
          <p className="text-gray-400 mt-2">
            مرحباً <span className="font-bold">{currentUser?.name}</span>. لتفعيل اشتراكك الأسبوعي، يرجى اتباع الخطوات التالية.
          </p>
        </header>

        <main className="space-y-6">
          <div className="text-right bg-gray-900 p-4 rounded-lg border border-gray-700">
            <h2 className="text-xl font-bold text-white mb-3">خطوات التفعيل:</h2>
            <ol className="list-decimal list-inside space-y-2 text-gray-300">
                <li>
                  حوّل مبلغ <span className="font-bold text-green-400">{SUBSCRIPTION_AMOUNT} دينار عراقي</span>
                  &nbsp;إلى رقم زين كاش التالي:
                  <div className="text-center my-2">
                    <p className="text-xl font-mono tracking-widest bg-gray-800 p-2 rounded mt-1 text-white">{ZAIN_CASH_NUMBER}</p>
                  </div>
                </li>
                <li>خذ لقطة شاشة (سكرين شوت) لوصل التحويل بعد نجاح العملية.</li>
                <li>اضغط على الزر أدناه وقم برفع صورة لقطة الشاشة.</li>
                <li>سيقوم النظام بالتحقق من الصورة وتفعيل حسابك تلقائياً.</li>
            </ol>
          </div>
        
          <div className="pt-4 border-t border-gray-700">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center text-center p-4">
                <SpinnerIcon className="w-12 h-12 animate-spin text-blue-400" />
                <p className="mt-4 text-lg">جاري التحقق من وصل الدفع...</p>
                <p className="text-sm text-gray-400">قد تستغرق هذه العملية لحظات.</p>
              </div>
            ) : (
              <>
                {error && <p className="text-red-400 text-sm mb-4 bg-red-900 border border-red-700 p-3 rounded-lg">{error}</p>}
                <button
                  onClick={handleUploadClick}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-4 rounded-lg transition-transform transform hover:scale-105 shadow-lg flex items-center justify-center space-x-3 rtl:space-x-reverse"
                  disabled={isLoading}
                >
                  <UploadIcon className="w-6 h-6" />
                  <span>رفع صورة وصل الدفع</span>
                </button>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default SubscriptionScreen;
