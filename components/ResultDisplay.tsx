import React from 'react';
import type { ScannedOrder } from '../types';
import UserIcon from './icons/UserIcon';
import PhoneIcon from './icons/PhoneIcon';
import PackageIcon from './icons/PackageIcon';
import MapPinIcon from './icons/MapPinIcon';
import DollarSignIcon from './icons/DollarSignIcon';
import WhatsAppIcon from './icons/WhatsAppIcon';
import TrashIcon from './icons/TrashIcon';

interface ResultDisplayProps {
  details: ScannedOrder;
  onDelete: () => void;
}

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="flex items-start space-x-4 rtl:space-x-reverse py-3 border-b border-gray-700 last:border-b-0">
    <div className="flex-shrink-0 text-blue-400 pt-1">{icon}</div>
    <div className="flex-1">
      <p className="text-sm text-gray-400">{label}</p>
      <div className="text-lg font-semibold text-white">{value || 'غير متوفر'}</div>
    </div>
  </div>
);

const convertArabicNumeralsToLatin = (inputStr: string): string => {
  if (!inputStr) return "";
  // This regex covers both Arabic (٠-٩) and Persian (۰-۹) numerals
  return inputStr.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => {
    return String(c.charCodeAt(0) & 0xf);
  });
};

const getWhatsAppLink = (details: ScannedOrder): string => {
    if (!details.phoneNumber) return '#';

    // Convert Arabic/Persian numerals to Latin numerals first
    const latinPhoneNumber = convertArabicNumeralsToLatin(details.phoneNumber);
    
    let cleanNumber = latinPhoneNumber.replace(/\D/g, '');
    if (cleanNumber.startsWith('0')) {
        cleanNumber = cleanNumber.substring(1);
    }

    const iraqiPhoneNumber = `964${cleanNumber}`;
    const message = `مرحباً، سيصلك طلب (${details.orderDescription || 'غير محدد'}) بسعر ${details.price || 'غير محدد'} خلال الساعات القادمة. هل أنت جاهز لاستلامه؟`;
    const encodedMessage = encodeURIComponent(message);

    return `https://wa.me/${iraqiPhoneNumber}?text=${encodedMessage}`;
};

const ResultDisplay: React.FC<ResultDisplayProps> = ({ details, onDelete }) => {
  const whatsappUrl = getWhatsAppLink(details);
  
  return (
    <div className="w-full max-w-md mx-auto bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      <div className="relative">
        <img src={details.image} alt="صورة الوصل" className="w-full h-48 object-cover" />
        <button
          onClick={onDelete}
          className="absolute top-3 right-3 bg-black bg-opacity-60 p-2 rounded-full text-white hover:bg-red-600 hover:text-white transition-all duration-200 ease-in-out transform hover:scale-110"
          aria-label="حذف الوصل"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>
      <div className="p-6 space-y-1">
          <InfoRow icon={<UserIcon className="w-6 h-6"/>} label="اسم الزبون" value={details.customerName} />
          <InfoRow 
            icon={<PhoneIcon className="w-6 h-6"/>} 
            label="رقم الهاتف" 
            value={
              details.phoneNumber ? (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-2 rtl:space-x-reverse text-green-400 hover:underline">
                  <span>{details.phoneNumber}</span>
                  <WhatsAppIcon className="w-5 h-5"/>
                </a>
              ) : 'غير متوفر'
            } 
          />
          <InfoRow icon={<PackageIcon className="w-6 h-6"/>} label="اسم الطلب" value={details.orderDescription} />
          <InfoRow icon={<MapPinIcon className="w-6 h-6"/>} label="العنوان" value={details.address} />
          <InfoRow icon={<DollarSignIcon className="w-6 h-6"/>} label="السعر" value={details.price} />
      </div>
    </div>
  );
};

export default ResultDisplay;
