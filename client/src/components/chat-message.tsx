import { Bot, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { format } from "date-fns";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  createdAt?: string | Date;
  isStreaming?: boolean;
}

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export function ChatMessage({ role, content, createdAt, isStreaming }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div
      className={cn(
        "flex w-full w-max-[800px] mx-auto gap-4 py-6 animate-in-slide group",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm border border-white/5",
          isUser ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"
        )}
      >
        {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
      </div>

      {/* Message Content */}
      <div
        className={cn(
          "flex flex-col gap-1 max-w-[85%]",
          isUser ? "items-end" : "items-start"
        )}
      >
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-medium text-muted-foreground">
            {isUser ? "You" : "AI Agent"}
          </span>
          {createdAt && !isStreaming && (
            <span className="text-[10px] text-muted-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity">
              {format(new Date(createdAt), "HH:mm")}
            </span>
          )}
        </div>

        <div
          className={cn(
            "relative px-5 py-3.5 shadow-sm text-sm md:text-base",
            isUser
              ? "bg-primary/10 text-foreground rounded-2xl rounded-tr-sm border border-primary/20"
              : "bg-secondary/40 text-foreground rounded-2xl rounded-tl-sm border border-border/50"
          )}
        >
          {isUser ? (
            <div className="whitespace-pre-wrap break-words">{content}</div>
          ) : (
            <div className="prose prose-invert max-w-none break-words">
              {content ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              ) : (
                isStreaming && (
                  <div className="flex items-center h-5 gap-1 text-muted-foreground">
                    <div className="w-1.5 h-1.5 bg-current rounded-full typing-dot" />
                    <div className="w-1.5 h-1.5 bg-current rounded-full typing-dot" />
                    <div className="w-1.5 h-1.5 bg-current rounded-full typing-dot" />
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
