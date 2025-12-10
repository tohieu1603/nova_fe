'use client';

import React from 'react';
import { Message } from '@/hooks/useChat';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Ticket, ShoppingCart, ExternalLink, Image, FileText, File, Bot, Check, CheckCheck } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
}

export default function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';

  // Loading state is now handled in ChatWidget
  if (message.isLoading) {
    return null;
  }

  // System message (handoff, etc)
  if (isSystem) {
    return (
      <div className="flex justify-center my-3">
        <div className="bg-gray-100 text-gray-600 text-xs px-4 py-2 rounded-full max-w-[80%] text-center">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-end gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar - only for assistant */}
      {!isUser && (
        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center flex-shrink-0 mb-0.5">
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}

      <div className={`max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Message bubble */}
        <div
          className={`relative ${
            isUser
              ? 'bg-indigo-600 text-white rounded-2xl rounded-br-md'
              : 'bg-white text-gray-800 rounded-2xl rounded-bl-md shadow-sm border border-gray-100'
          } px-4 py-2.5`}
        >
          {/* Attachments (for user messages) */}
          {message.attachments && message.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {message.attachments.map((attachment) => {
                const getIcon = () => {
                  if (attachment.isImage) return Image;
                  if (attachment.mimetype?.includes('pdf')) return FileText;
                  return File;
                };
                const Icon = getIcon();

                return attachment.isImage && attachment.thumbnail ? (
                  <div key={attachment.id} className="relative rounded-lg overflow-hidden">
                    <img
                      src={`${process.env.NEXT_PUBLIC_API_URL?.replace('/api', '')}${attachment.thumbnail}`}
                      alt={attachment.originalName}
                      className="w-20 h-20 object-cover"
                    />
                  </div>
                ) : (
                  <div
                    key={attachment.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs ${
                      isUser ? 'bg-indigo-500/30' : 'bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="max-w-[100px] truncate">{attachment.originalName}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Content with markdown-like formatting */}
          <div className={`text-[15px] leading-relaxed ${isUser ? '' : ''}`}>
            {formatContent(message.content, isUser)}
          </div>

          {/* Ticket Code */}
          {message.ticketCode && (
            <div className="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
              <Ticket className="w-4 h-4 text-amber-600" />
              <span className="text-sm text-amber-800">
                Mã ticket: <strong className="font-semibold">{message.ticketCode}</strong>
              </span>
            </div>
          )}

          {/* Checkout Link */}
          {message.checkoutLink && (
            <a
              href={message.checkoutLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white py-2.5 px-4 rounded-xl transition-colors font-medium text-sm"
            >
              <ShoppingCart className="w-4 h-4" />
              Thanh toán ngay
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Timestamp & status */}
        <div className={`flex items-center gap-1.5 mt-1 px-1 ${isUser ? 'flex-row-reverse' : ''}`}>
          <span className="text-[11px] text-gray-400">
            {format(new Date(message.timestamp), 'HH:mm', { locale: vi })}
          </span>
          {isUser && (
            <CheckCheck className="w-3.5 h-3.5 text-indigo-400" />
          )}
        </div>
      </div>
    </div>
  );
}

// Simple markdown-like formatting with URL detection
function formatContent(content: string, isUser: boolean) {
  // First, split by URLs
  const urlRegex = /(https?:\/\/[^\s<>"{}|\\^`\[\]]+)/g;
  const parts = content.split(urlRegex);

  return parts.map((part, index) => {
    // Check if this part is a URL
    if (urlRegex.test(part)) {
      // Reset regex lastIndex
      urlRegex.lastIndex = 0;

      // Truncate long URLs for display
      const displayUrl = part.length > 40 ? part.substring(0, 37) + '...' : part;

      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 hover:underline break-all ${
            isUser
              ? 'text-indigo-200 hover:text-white'
              : 'text-indigo-600 hover:text-indigo-800'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <ExternalLink className="w-3 h-3 flex-shrink-0" />
          <span>{displayUrl}</span>
        </a>
      );
    }

    // Process bold text within non-URL parts
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((boldPart, boldIndex) => {
      if (boldPart.startsWith('**') && boldPart.endsWith('**')) {
        return (
          <strong key={`${index}-${boldIndex}`} className="font-semibold">
            {boldPart.slice(2, -2)}
          </strong>
        );
      }
      return boldPart;
    });
  });
}
