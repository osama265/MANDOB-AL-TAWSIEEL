
import React from 'react';
import CameraIcon from './icons/CameraIcon';
import UploadIcon from './icons/UploadIcon';

interface ScanOptionsDialogProps {
  isOpen: boolean;
  onCamera: () => void;
  onUpload: () => void;
  onCancel: () => void;
}

const ScanOptionsDialog: React.FC<ScanOptionsDialogProps> = ({ isOpen, onCamera, onUpload, onCancel }) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-sm text-center">
        <h3 className="text-white text-xl font-bold mb-6">اختر طريقة الإدخال</h3>
        <div className="space-y-4 mb-6">
          <button
            onClick={onCamera}
            className="w-full flex items-center justify-center space-x-3 rtl:space-x-reverse bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            <CameraIcon className="w-6 h-6" />
            <span>التقاط صورة</span>
          </button>
          <button
            onClick={onUpload}
            className="w-full flex items-center justify-center space-x-3 rtl:space-x-reverse bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
          >
            <UploadIcon className="w-6 h-6" />
            <span>رفع صورة من الجهاز</span>
          </button>
        </div>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-white transition-colors"
        >
          إلغاء
        </button>
      </div>
    </div>
  );
};

export default ScanOptionsDialog;
