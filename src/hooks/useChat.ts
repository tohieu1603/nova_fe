/**
 * Nova AI Sales - Chat Hook
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { chatApi, FileAttachment } from '@/lib/api';
import { v4 as uuidv4 } from 'uuid';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'customer';
  content: string;
  timestamp: Date;
  products?: any[];
  quickReplies?: string[];
  isLoading?: boolean;
  ticketCode?: string;
  checkoutLink?: string;
  attachments?: FileAttachment[];
}

interface UseChatOptions {
  channelUserId?: string;
  channel?: string;
  customerId?: string;
  phone?: string;
}

export function useChat(options: UseChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [channelUserId] = useState(options.channelUserId || uuidv4());
  const [channel] = useState(options.channel || 'web');
  const [customerId] = useState(options.customerId);
  const [phone] = useState(options.phone);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [lastMessageId, setLastMessageId] = useState<string | null>(null);
  const [aiDisabled, setAiDisabled] = useState(false);

  // Track last known message count for polling
  const lastKnownCountRef = useRef(0);

  // Load chat history when conversationId is set (from session restore or verifyPin)
  useEffect(() => {
    const loadHistory = async () => {
      // Skip if history already loaded
      if (historyLoaded) return;

      // Skip if messages already exist (set by setInitialMessages)
      if (messages.length > 0) {
        setHistoryLoaded(true);
        return;
      }

      // If we have conversationId, load history from backend
      if (conversationId) {
        try {
          const response = await chatApi.getHistory(conversationId, 50);

          if (response.success && response.data?.messages?.length > 0) {
            const historyMessages: Message[] = response.data.messages.map((msg: any) => ({
              id: msg.id || uuidv4(),
              role: msg.role === 'customer' ? 'user' : msg.role,
              content: msg.content,
              timestamp: new Date(msg.created_at || msg.timestamp || Date.now()),
              products: msg.metadata?.products,
              quickReplies: msg.metadata?.quickReplies,
            }));

            // Track last message for polling
            const lastMsg = response.data.messages[response.data.messages.length - 1];
            if (lastMsg?.id) setLastMessageId(lastMsg.id);
            lastKnownCountRef.current = historyMessages.length;

            // Check ai_disabled status
            if (response.data.ai_disabled) setAiDisabled(true);

            setMessages([
              {
                id: 'welcome-back',
                role: 'assistant',
                content: 'Chào mừng bạn quay lại! 👋 Đây là lịch sử trò chuyện trước. Có gì mình giúp tiếp được không?',
                timestamp: new Date(),
              },
              ...historyMessages,
            ]);
            setHistoryLoaded(true);
            return;
          }
        } catch (error) {
          console.error('Failed to load chat history:', error);
        }
      }

      // Default welcome message for guests or when no history
      if (!customerId) {
        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            content: 'Chào bạn! Mình là Nova - trợ lý AI của shop. Có gì mình giúp được bạn không? 😊',
            timestamp: new Date(),
          },
        ]);
        setHistoryLoaded(true);
      }
    };

    loadHistory();
  }, [conversationId, customerId, historyLoaded, messages.length]);

  // ═══════════════════════════════════════════════════════════════════════════════
  // POLLING: Check for new messages from admin every 3 seconds
  // ═══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (!conversationId || !historyLoaded) return;

    const pollNewMessages = async () => {
      try {
        const response = await chatApi.getHistory(conversationId, 50);

        if (response.success && response.data?.messages) {
          const serverMessages = response.data.messages;

          // Check ai_disabled status change
          if (response.data.ai_disabled !== aiDisabled) {
            setAiDisabled(response.data.ai_disabled);
          }

          // Only process if there are new messages
          if (serverMessages.length > lastKnownCountRef.current) {
            // Get only the new messages we don't have
            const newMessages = serverMessages.slice(lastKnownCountRef.current);

            // Filter to only assistant/system messages (admin replies)
            const adminMessages = newMessages.filter(
              (msg: any) => msg.role === 'assistant' || msg.role === 'system'
            );

            if (adminMessages.length > 0) {
              const formattedNewMessages: Message[] = adminMessages.map((msg: any) => ({
                id: msg.id || uuidv4(),
                role: msg.role,
                content: msg.content,
                timestamp: new Date(msg.created_at || Date.now()),
                products: msg.metadata?.products,
                quickReplies: msg.metadata?.quickReplies,
              }));

              setMessages((prev) => {
                // Filter out any loading messages and duplicates
                const filtered = prev.filter((m) => !m.isLoading);
                const existingIds = new Set(filtered.map((m) => m.id));
                const uniqueNew = formattedNewMessages.filter((m) => !existingIds.has(m.id));
                return [...filtered, ...uniqueNew];
              });
            }

            // Update tracked count
            lastKnownCountRef.current = serverMessages.length;
            const lastMsg = serverMessages[serverMessages.length - 1];
            if (lastMsg?.id) setLastMessageId(lastMsg.id);
          }
        }
      } catch (error) {
        // Silent fail for polling
        console.debug('Polling error:', error);
      }
    };

    // Poll every 3 seconds
    const intervalId = setInterval(pollNewMessages, 3000);

    return () => clearInterval(intervalId);
  }, [conversationId, historyLoaded, aiDisabled]);

  const sendMessage = useCallback(
    async (content: string, attachments?: FileAttachment[]) => {
      // Must have content or attachments
      if ((!content.trim() && !attachments?.length) || isLoading) return;

      // Add user message
      const userMessage: Message = {
        id: uuidv4(),
        role: 'user',
        content: content || (attachments?.length ? `Gửi ${attachments.length} file` : ''),
        timestamp: new Date(),
        attachments,
      };
      setMessages((prev) => [...prev, userMessage]);

      // Add loading message
      const loadingId = uuidv4();
      setMessages((prev) => [
        ...prev,
        {
          id: loadingId,
          role: 'assistant',
          content: '',
          timestamp: new Date(),
          isLoading: true,
        },
      ]);
      setIsLoading(true);

      try {
        const response = await chatApi.sendMessage({
          message: content || '',
          channel,
          channelUserId: customerId || channelUserId,
          conversationId,
          customerId,
          phone,
          attachments,
        });

        // Remove loading and add response
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== loadingId);
          return [
            ...filtered,
            {
              id: uuidv4(),
              role: 'assistant',
              content: response.data.text,
              timestamp: new Date(),
              products: response.data.products,
              quickReplies: response.data.quickReplies,
              ticketCode: response.data.ticketCode,
              checkoutLink: response.data.checkoutLink,
            },
          ];
        });

        // Update conversation ID if new
        if (response.data.conversationId) {
          setConversationId(response.data.conversationId);
        }
      } catch (error) {
        console.error('Chat error:', error);
        // Remove loading and add error
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== loadingId);
          return [
            ...filtered,
            {
              id: uuidv4(),
              role: 'assistant',
              content: 'Xin lỗi, mình gặp chút vấn đề. Bạn thử lại sau nhé! 😅',
              timestamp: new Date(),
            },
          ];
        });
      } finally {
        setIsLoading(false);
      }
    },
    [channel, channelUserId, conversationId, isLoading, customerId, phone]
  );

  const handleQuickReply = useCallback(
    (reply: string) => {
      sendMessage(reply);
    },
    [sendMessage]
  );

  const clearMessages = useCallback(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: customerId
          ? 'Cuộc trò chuyện mới! Mình là Nova, có gì mình giúp bạn không? 😊'
          : 'Chào bạn! Mình là Nova - trợ lý AI của shop. Có gì mình giúp được bạn không? 😊',
        timestamp: new Date(),
      },
    ]);
    setConversationId(undefined);
    setHistoryLoaded(false);
  }, [customerId]);

  // Set initial messages from external source (e.g., auth response)
  const setInitialMessages = useCallback((msgs: Message[], convId?: string) => {
    setMessages(msgs);
    if (convId) {
      setConversationId(convId);
    }
    setHistoryLoaded(true);
  }, []);

  // Update conversation ID externally
  const updateConversationId = useCallback((convId: string) => {
    setConversationId(convId);
  }, []);

  const requestHandoff = useCallback(async () => {
    if (!conversationId) return;

    try {
      await chatApi.requestHandoff(conversationId, 'Khách hàng yêu cầu nói chuyện với nhân viên');
      setMessages((prev) => [
        ...prev,
        {
          id: uuidv4(),
          role: 'system',
          content: '📞 Đã chuyển cuộc trò chuyện cho nhân viên hỗ trợ. Vui lòng chờ trong giây lát.',
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      console.error('Handoff error:', error);
    }
  }, [conversationId]);

  return {
    messages,
    isLoading,
    sendMessage,
    handleQuickReply,
    clearMessages,
    requestHandoff,
    conversationId,
    channelUserId,
    setInitialMessages,
    updateConversationId,
    aiDisabled,
  };
}
