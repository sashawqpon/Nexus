import { useEffect, useRef, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { SendHorizontal, Loader2, ArrowDown, Edit2, Check, X } from "lucide-react";
import { useConversation, useChatStream, useUpdateConversation } from "@/hooks/use-chat";
import { ChatMessage } from "@/components/chat-message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

export function Chat() {
  const [, params] = useRoute("/c/:id");
  const [, setLocation] = useLocation();
  const conversationId = params?.id ? parseInt(params.id, 10) : null;
  
  const { data: conversation, isLoading, isError } = useConversation(conversationId);
  const { sendMessage, isStreaming, streamingContent, streamingUserMessage } = useChatStream(conversationId);
  const updateMutation = useUpdateConversation();
  
  const [input, setInput] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (conversation) {
      setEditedTitle(conversation.title || "");
    }
  }, [conversation]);

  const handleUpdateTitle = async () => {
    if (!conversationId || !editedTitle.trim()) return;
    await updateMutation.mutateAsync({ id: conversationId, title: editedTitle });
    setIsEditingTitle(false);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Auto scroll when messages change or streaming
  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, streamingContent, streamingUserMessage]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isStreaming) return;

    const content = input.trim();
    setInput("");
    await sendMessage(content);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (isError || !conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-background text-muted-foreground">
        <p className="mb-4">Conversation not found or access denied.</p>
        <Button variant="outline" onClick={() => window.location.href = '/'}>Return Home</Button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden relative bg-background">
      {/* Header */}
      <header className="flex-shrink-0 h-14 border-b border-border/50 flex items-center px-6 bg-background/80 backdrop-blur-md z-10 justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {isEditingTitle ? (
            <div className="flex items-center gap-2 w-full max-w-sm">
              <Input 
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="h-8 text-sm"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleUpdateTitle()}
              />
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={handleUpdateTitle}>
                <Check className="w-4 h-4 text-green-500" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEditingTitle(false)}>
                <X className="w-4 h-4 text-destructive" />
              </Button>
            </div>
          ) : (
            <>
              <h2 className="font-display font-semibold text-foreground truncate">
                {conversation.title || "Conversation"}
              </h2>
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-6 w-6 opacity-40 hover:opacity-100" 
                onClick={() => setIsEditingTitle(true)}
              >
                <Edit2 className="w-3 h-3" />
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 md:px-8 py-6 scroll-smooth"
      >
        <div className="max-w-3xl mx-auto flex flex-col pb-4">
          {conversation.messages.length === 0 && !streamingUserMessage && (
            <div className="flex flex-col items-center justify-center text-center mt-20 text-muted-foreground opacity-60">
              <div className="w-16 h-16 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
                <ArrowDown className="w-8 h-8" />
              </div>
              <p>Type a message below to start the conversation.</p>
            </div>
          )}

          {conversation.messages.map((msg) => (
            <ChatMessage 
              key={msg.id}
              role={msg.role as "user" | "assistant"}
              content={msg.content}
              createdAt={msg.createdAt}
            />
          ))}

          {/* Optimistic / Streaming Messages */}
          {streamingUserMessage && (
            <ChatMessage role="user" content={streamingUserMessage} isStreaming={true} />
          )}
          {(isStreaming || streamingContent) && (
            <ChatMessage role="assistant" content={streamingContent} isStreaming={true} />
          )}
          
          <div ref={bottomRef} className="h-4" />
        </div>
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 bg-background/80 backdrop-blur-xl border-t border-border/50 p-4">
        <div className="max-w-3xl mx-auto relative">
          <form 
            onSubmit={handleSubmit}
            className="relative flex items-end gap-2 bg-secondary/30 rounded-xl border border-border/50 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all shadow-sm"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Nexus AI..."
              className="min-h-[56px] max-h-72 resize-none border-0 bg-transparent focus-visible:ring-0 px-4 py-4 text-base shadow-none"
              rows={1}
            />
            <div className="pb-3 pr-3 flex-shrink-0">
              <Button 
                type="submit" 
                size="icon" 
                disabled={!input.trim() || isStreaming}
                className="rounded-lg w-10 h-10 bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {isStreaming ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <SendHorizontal className="w-5 h-5 ml-0.5" />
                )}
              </Button>
            </div>
          </form>
          <div className="text-center mt-2">
            <span className="text-[10px] text-muted-foreground/60 font-mono">
              AI can make mistakes. Consider verifying important information.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
