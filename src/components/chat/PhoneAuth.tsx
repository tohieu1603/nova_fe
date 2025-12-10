'use client';

import React, { useState } from 'react';
import { Phone, Lock, ArrowRight, Eye, EyeOff, AlertCircle, CheckCircle } from 'lucide-react';
import { authApi } from '@/lib/api';
import { AxiosError } from 'axios';

export interface AuthData {
  phone: string;
  customerId: string;
  isNewUser: boolean;
  name?: string | null;
}

interface PhoneAuthProps {
  onAuthenticated: (data: AuthData) => void;
  onSkip?: () => void;
}

type Step = 'phone' | 'create_pin' | 'verify_pin';

export default function PhoneAuth({ onAuthenticated, onSkip }: PhoneAuthProps) {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [attemptsRemaining, setAttemptsRemaining] = useState(3);

  // Validate phone format (Vietnam)
  const validatePhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    return /^(0|84)(3|5|7|8|9)[0-9]{8}$/.test(cleaned);
  };

  // Format phone display
  const formatPhone = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length <= 4) return cleaned;
    if (cleaned.length <= 7) return `${cleaned.slice(0, 4)} ${cleaned.slice(4)}`;
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7, 10)}`;
  };

  // Handle phone submit
  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanedPhone = phone.replace(/\D/g, '');
    if (!validatePhone(cleanedPhone)) {
      setError('Số điện thoại không hợp lệ');
      return;
    }

    setIsLoading(true);
    try {
      const response = await authApi.checkPhone(cleanedPhone);

      if (response.success) {
        const { customerId, hasPin, name } = response.data;
        setCustomerId(customerId);
        setCustomerName(name);
        setStep(hasPin ? 'verify_pin' : 'create_pin');
      } else {
        setError(response.message || 'Có lỗi xảy ra');
      }
    } catch (err) {
      const error = err as AxiosError<{ message?: string }>;
      console.error('Phone check error:', error);
      setError(error.response?.data?.message || 'Không thể kết nối server. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle create PIN
  const handleCreatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (pin.length !== 6) {
      setError('Mã PIN phải có 6 chữ số');
      return;
    }

    if (!/^\d{6}$/.test(pin)) {
      setError('Mã PIN chỉ được chứa số');
      return;
    }

    if (pin !== confirmPin) {
      setError('Mã PIN xác nhận không khớp');
      return;
    }

    setIsLoading(true);
    try {
      const response = await authApi.createPin(customerId, pin);

      if (response.success) {
        // Save session
        localStorage.setItem('nova_session', JSON.stringify({
          customerId,
          phone: phone.replace(/\D/g, ''),
          name: customerName,
        }));

        onAuthenticated({
          phone: phone.replace(/\D/g, ''),
          customerId,
          isNewUser: true,
          name: customerName,
        });
      } else {
        setError(response.message || 'Không thể tạo mã PIN');
      }
    } catch (err) {
      const error = err as AxiosError<{ message?: string }>;
      console.error('Create PIN error:', error);
      setError(error.response?.data?.message || 'Không thể kết nối server');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle verify PIN
  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (pin.length !== 6) {
      setError('Mã PIN phải có 6 chữ số');
      return;
    }

    setIsLoading(true);
    try {
      const frontendSessionId = 'web-' + Date.now();
      const response = await authApi.verifyPin(customerId, pin, frontendSessionId);

      if (response.success) {
        // Save session
        localStorage.setItem('nova_session', JSON.stringify({
          customerId,
          phone: phone.replace(/\D/g, ''),
          sessionId: response.data.sessionId,
          expiresAt: response.data.expiresAt,
          name: customerName,
        }));

        onAuthenticated({
          phone: phone.replace(/\D/g, ''),
          customerId,
          isNewUser: false,
          name: customerName,
        });
      }
    } catch (err) {
      const error = err as AxiosError<{ message?: string }>;
      console.error('Verify PIN error:', error);

      if (error.response?.status === 401) {
        const msg = error.response?.data?.message || '';
        const remaining = msg.match(/(\d+) attempt/)?.[1];
        setAttemptsRemaining(remaining ? parseInt(remaining) : attemptsRemaining - 1);
        setError(`Mã PIN không đúng. Còn ${remaining || attemptsRemaining - 1} lần thử.`);
        setPin('');
      } else if (error.response?.status === 423) {
        setError('Tài khoản bị khóa. Vui lòng thử lại sau 15 phút.');
      } else {
        setError(error.response?.data?.message || 'Có lỗi xảy ra');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // PIN input handler
  const handlePinChange = (value: string, setter: (v: string) => void) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 6);
    setter(cleaned);
  };

  return (
    <div className="w-[380px] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-center">
        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
          {step === 'phone' ? (
            <Phone className="w-8 h-8 text-white" />
          ) : (
            <Lock className="w-8 h-8 text-white" />
          )}
        </div>
        <h2 className="text-xl font-bold text-white">
          {step === 'phone' && 'Đăng nhập / Đăng ký'}
          {step === 'create_pin' && 'Tạo mã bảo mật'}
          {step === 'verify_pin' && 'Xác minh tài khoản'}
        </h2>
        <p className="text-white/80 text-sm mt-1">
          {step === 'phone' && 'Nhập số điện thoại để bắt đầu'}
          {step === 'create_pin' && 'Tạo mã PIN 6 số để bảo vệ cuộc trò chuyện'}
          {step === 'verify_pin' && 'Nhập mã PIN để xem lại lịch sử chat'}
        </p>
      </div>

      {/* Form */}
      <div className="p-6">
        {/* Phone Step */}
        {step === 'phone' && (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Số điện thoại
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="tel"
                  value={formatPhone(phone)}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="0912 345 678"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg"
                  disabled={isLoading}
                  autoFocus
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={!phone || isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Tiếp tục <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="w-full text-gray-500 hover:text-gray-700 py-2 text-sm"
              >
                Chat không cần đăng nhập
              </button>
            )}
          </form>
        )}

        {/* Create PIN Step */}
        {step === 'create_pin' && (
          <form onSubmit={handleCreatePin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tạo mã PIN (6 số)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value, setPin)}
                  placeholder="• • • • • •"
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg text-center tracking-widest"
                  maxLength={6}
                  disabled={isLoading}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPin ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Xác nhận mã PIN
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => handlePinChange(e.target.value, setConfirmPin)}
                  placeholder="• • • • • •"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg text-center tracking-widest"
                  maxLength={6}
                  disabled={isLoading}
                />
              </div>
            </div>

            {pin.length === 6 && confirmPin.length === 6 && pin === confirmPin && (
              <div className="flex items-center gap-2 text-green-600 text-sm bg-green-50 p-3 rounded-lg">
                <CheckCircle className="w-4 h-4" />
                Mã PIN khớp!
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={pin.length !== 6 || confirmPin.length !== 6 || isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Tạo mã PIN <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setPin('');
                setConfirmPin('');
                setError('');
              }}
              className="w-full text-gray-500 hover:text-gray-700 py-2 text-sm"
            >
              ← Quay lại
            </button>
          </form>
        )}

        {/* Verify PIN Step */}
        {step === 'verify_pin' && (
          <form onSubmit={handleVerifyPin} className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-gray-600 text-sm">
                Số điện thoại: <span className="font-semibold">{formatPhone(phone)}</span>
              </p>
              {customerName && (
                <p className="text-gray-800 font-medium mt-1">
                  Chào mừng quay lại, {customerName}!
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nhập mã PIN
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value, setPin)}
                  placeholder="• • • • • •"
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-lg text-center tracking-widest"
                  maxLength={6}
                  disabled={isLoading}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showPin ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={pin.length !== 6 || isLoading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  Xác nhận <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('phone');
                setPin('');
                setError('');
              }}
              className="w-full text-gray-500 hover:text-gray-700 py-2 text-sm"
            >
              ← Đổi số điện thoại
            </button>
          </form>
        )}

        {/* Info */}
        <div className="mt-6 pt-4 border-t text-center">
          <p className="text-xs text-gray-500">
            🔒 Mã PIN giúp bảo vệ lịch sử trò chuyện của bạn
          </p>
        </div>
      </div>
    </div>
  );
}
