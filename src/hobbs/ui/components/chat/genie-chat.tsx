import { useState, useRef, useEffect } from "react";
import { Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { GenieMessage } from "./genie-message";
import {
  useGenieStartConversation,
  useGenieCreateMessage,
  useGenieSendFeedback,
  type GenieMessageOut,
} from "@/lib/api";

interface ChatMessage {
  id: string;
  content: string;
  isUser: boolean;
  genieMessage?: GenieMessageOut;
  feedbackSent?: boolean;
}

export function GenieChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const startConversation = useGenieStartConversation();
  const createMessage = useGenieCreateMessage();
  const sendFeedback = useGenieSendFeedback();

  const isLoading = startConversation.isPending || createMessage.isPending;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");

    // Add user message to chat
    const userMsgId = `user-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, content: userMessage, isUser: true },
    ]);

    try {
      let response: GenieMessageOut;

      if (!conversationId) {
        // Start new conversation
        const result = await startConversation.mutateAsync({
          params: {},
          data: { content: userMessage },
        });
        response = result.data;
        setConversationId(response.conversation_id);
      } else {
        // Continue existing conversation
        const result = await createMessage.mutateAsync({
          params: {},
          data: {
            conversation_id: conversationId,
            content: userMessage,
          },
        });
        response = result.data;
      }

      // Add Genie response to chat
      setMessages((prev) => [
        ...prev,
        {
          id: response.message_id,
          content: response.content,
          isUser: false,
          genieMessage: response,
        },
      ]);
    } catch (err) {
      console.error("Failed to send message:", err);
      // Add error message
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          content: "Failed to get a response. Please try again.",
          isUser: false,
        },
      ]);
    }
  };

  const handleFeedback = async (messageId: string, rating: "POSITIVE" | "NEGATIVE") => {
    if (!conversationId) return;

    try {
      await sendFeedback.mutateAsync({
        params: {},
        data: {
          conversation_id: conversationId,
          message_id: messageId,
          rating,
        },
      });
      // Mark feedback as sent
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, feedbackSent: true } : msg
        )
      );
    } catch (err) {
      console.error("Failed to send feedback:", err);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-12">
            <div className="rounded-full bg-primary/10 p-4">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Genie Chat</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Ask questions about your data in natural language. Genie will
                help you explore and analyze your datasets.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <GenieMessage
                key={msg.id}
                message={
                  msg.genieMessage || {
                    message_id: msg.id,
                    conversation_id: conversationId || "",
                    content: msg.content,
                    attachments: [],
                  }
                }
                isUser={msg.isUser}
                onFeedback={
                  !msg.isUser && msg.genieMessage
                    ? (rating) => handleFeedback(msg.id, rating)
                    : undefined
                }
                feedbackSent={msg.feedbackSent}
              />
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted/50 rounded-lg p-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-muted-foreground">
                    Genie is thinking...
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </ScrollArea>

      {/* Input area */}
      <div className="border-t p-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question about your data..."
            className="min-h-[44px] max-h-[200px] resize-none"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
        <p className="text-xs text-muted-foreground mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
