'use client';

import { useState, useEffect } from 'react';
import ChatWidget from '@/components/chat/ChatWidget';
import PhoneAuth, { AuthData } from '@/components/chat/PhoneAuth';
import { MessageCircle, LogOut } from 'lucide-react';

export default function Home() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authData, setAuthData] = useState<AuthData | null>(null);

  // Check for existing session on mount
  useEffect(() => {
    const saved = localStorage.getItem('nova_session');
    if (saved) {
      try {
        const session = JSON.parse(saved);
        // Check if session is still valid
        if (session.expiresAt && new Date(session.expiresAt) > new Date()) {
          setAuthData({
            phone: session.phone,
            customerId: session.customerId,
            isNewUser: false,
          });
        } else {
          localStorage.removeItem('nova_session');
        }
      } catch (e) {
        localStorage.removeItem('nova_session');
      }
    }
  }, []);

  const handleChatClick = () => {
    if (authData) {
      // Already authenticated
      setIsChatOpen(true);
    } else {
      // Show auth flow
      setShowAuth(true);
    }
  };

  const handleAuthenticated = (data: AuthData) => {
    setAuthData(data);
    setShowAuth(false);
    setIsChatOpen(true);
  };

  const handleSkipAuth = () => {
    setShowAuth(false);
    setIsChatOpen(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('nova_session');
    setAuthData(null);
    setIsChatOpen(false);
  };

  const formatPhone = (phone: string) => {
    if (phone.length === 10) {
      return `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}`;
    }
    return phone;
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Nova AI Sales
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Trợ lý AI thông minh - Tư vấn bán hàng 24/7 qua mọi kênh
          </p>

          {/* User Info (if logged in) */}
          {authData && (
            <div className="inline-flex items-center gap-3 bg-white px-4 py-2 rounded-full shadow-md mb-6">
              <span className="text-gray-600">
                📱 {formatPhone(authData.phone)}
              </span>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-red-500 transition-colors"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="flex justify-center gap-4 mb-12">
            <button
              onClick={handleChatClick}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-xl font-semibold transition-all hover:scale-105 flex items-center gap-2"
            >
              <MessageCircle className="w-5 h-5" />
              Chat với Nova
            </button>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mt-16">
            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-indigo-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🧠</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">AI Thông Minh</h3>
              <p className="text-gray-600">
                Hiểu ngữ cảnh, nhớ lịch sử, tư vấn chính xác như nhân viên thực
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">💎</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">VIP Treatment</h3>
              <p className="text-gray-600">
                Nhận diện khách VIP, ưu đãi đặc biệt, hỗ trợ ưu tiên
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow">
              <div className="w-16 h-16 bg-amber-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔗</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Đa Kênh</h3>
              <p className="text-gray-600">
                Web, Zalo, Messenger - Một bộ não AI phục vụ mọi nơi
              </p>
            </div>
          </div>

          {/* Security Feature */}
          <div className="mt-12 bg-white p-6 rounded-2xl shadow-lg max-w-md mx-auto">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <span className="text-2xl">🔒</span>
              </div>
              <div className="text-left">
                <h4 className="font-semibold text-gray-900">Bảo mật PIN 6 số</h4>
                <p className="text-sm text-gray-600">
                  Lịch sử chat được mã hóa và bảo vệ bằng mã PIN cá nhân
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Modal */}
      {showAuth && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <PhoneAuth
            onAuthenticated={handleAuthenticated}
            onSkip={handleSkipAuth}
          />
        </div>
      )}

      {/* Chat Widget */}
      {isChatOpen && (
        <div className="fixed bottom-4 right-4 z-50">
          <ChatWidget
            onClose={() => setIsChatOpen(false)}
            customerId={authData?.customerId}
            phone={authData?.phone}
          />
        </div>
      )}

      {/* Chat Button (when closed) */}
      {!isChatOpen && !showAuth && (
        <button
          onClick={handleChatClick}
          className="fixed bottom-6 right-6 z-50 bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-110"
        >
          <MessageCircle className="w-6 h-6" />
        </button>
      )}
    </main>
  );
}
