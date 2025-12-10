'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import ChatWidget from '@/components/chat/ChatWidget';

function WidgetContent() {
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  const [config, setConfig] = useState({
    shopId: 'default',
    primaryColor: '#4F46E5',
    ref: '',
  });

  useEffect(() => {
    setMounted(true);

    // Get config from URL params
    const shopId = searchParams.get('shop') || 'default';
    const primaryColor = searchParams.get('color') || '#4F46E5';
    const ref = searchParams.get('ref') || '';

    setConfig({ shopId, primaryColor, ref });

    // Notify parent that widget is ready
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'nova-widget-ready' }, '*');
    }

    // Listen for messages from parent
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'nova-widget-toggle') {
        // Handle toggle if needed
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [searchParams]);

  const handleClose = () => {
    // Notify parent to close widget
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'nova-close-widget' }, '*');
    }
  };

  if (!mounted) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="h-screen w-full"
      style={{ '--primary-color': config.primaryColor } as React.CSSProperties}
    >
      <ChatWidget
        onClose={handleClose}
        embedded={true}
        shopId={config.shopId}
      />
    </div>
  );
}

export default function WidgetPage() {
  return (
    <Suspense fallback={
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <WidgetContent />
    </Suspense>
  );
}
