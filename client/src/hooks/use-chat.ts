import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// Fetch all conversations
export function useConversations() {
  return useQuery({
    queryKey: [api.conversations.list.path],
    queryFn: async () => {
      const res = await fetch(api.conversations.list.path);
      if (!res.ok) throw new Error("Failed to fetch conversations");
      return await res.json();
    },
  });
}

// Fetch a single conversation with its messages
export function useConversation(id: number | null) {
  return useQuery({
    queryKey: [api.conversations.get.path, id],
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.conversations.get.path, { id });
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch conversation");
      return await res.json();
    },
    enabled: !!id,
  });
}

// Create a new conversation
export function useCreateConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (title?: string) => {
      const res = await fetch(api.conversations.create.path, {
        method: api.conversations.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error("Failed to create conversation");
      return await res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Could not create new conversation.",
        variant: "destructive",
      });
    },
  });
}

// Update a conversation (Rename)
export function useUpdateConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, title }: { id: number; title: string }) => {
      const url = buildUrl(api.conversations.update.path, { id });
      const res = await fetch(url, {
        method: api.conversations.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error("Failed to update conversation");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.conversations.get.path] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Could not rename conversation.",
        variant: "destructive",
      });
    },
  });
}

// Delete a conversation
export function useDeleteConversation() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.conversations.delete.path, { id });
      const res = await fetch(url, { method: api.conversations.delete.method });
      if (!res.ok) throw new Error("Failed to delete conversation");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.conversations.list.path] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Could not delete conversation.",
        variant: "destructive",
      });
    },
  });
}

// Fetch usage stats
export function useUsage() {
  return useQuery({
    queryKey: ["usage", localStorage.getItem("adminKey")],
    queryFn: async () => {
      const adminKey = localStorage.getItem("adminKey");
      const url = adminKey ? `${api.usage.get.path}?adminKey=${adminKey}` : api.usage.get.path;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch usage");
      return await res.json();
    },
  });
}

// Admin Hooks
export function useAdminUsers() {
  const adminKey = localStorage.getItem("adminKey");
  return useQuery<any[]>({
    queryKey: [api.admin.users.list.path, adminKey],
    queryFn: async () => {
      const res = await fetch(`${api.admin.users.list.path}?adminKey=${adminKey}`);
      if (!res.ok) throw new Error("Unauthorized");
      return await res.json();
    },
    enabled: !!adminKey,
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();
  const adminKey = localStorage.getItem("adminKey");
  return useMutation({
    mutationFn: async ({ id, updates }: { id: number; updates: any }) => {
      const res = await fetch(`${buildUrl(api.admin.users.update.path, { id })}?adminKey=${adminKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to update user");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.users.list.path] });
    },
  });
}

export function useDeleteAdminUser() {
  const queryClient = useQueryClient();
  const adminKey = localStorage.getItem("adminKey");
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`${buildUrl(api.admin.users.delete.path, { id })}?adminKey=${adminKey}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete user");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.users.list.path] });
    },
  });
}

// Handle streaming chat interaction
export function useChatStream(conversationId: number | null) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [streamingUserMessage, setStreamingUserMessage] = useState("");

  const sendMessage = useCallback(
    async (content: string) => {
      if (!conversationId) return;
      
      setIsStreaming(true);
      setStreamingContent("");
      setStreamingUserMessage(content);

      const adminKey = localStorage.getItem("adminKey") || undefined;

      try {
        const url = buildUrl(api.messages.create.path, { id: conversationId });
        const res = await fetch(url, {
          method: api.messages.create.method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, adminKey }),
        });

        if (res.status === 403) {
          toast({
            title: "Rate Limit Reached",
            description: "Please enter an Admin Key to continue.",
            variant: "destructive",
          });
          setIsStreaming(false);
          setStreamingUserMessage("");
          return;
        }

        if (!res.ok) throw new Error("Failed to send message");
        if (!res.body) throw new Error("No response body");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.slice(6);
              if (!dataStr.trim()) continue;

              try {
                const data = JSON.parse(dataStr);
                
                if (data.error) {
                  throw new Error(data.error);
                }
                
                if (data.content) {
                  setStreamingContent((prev) => prev + data.content);
                }

                if (data.done) {
                  // Invalidate queries to fetch the fully saved messages
                  queryClient.invalidateQueries({
                    queryKey: [api.conversations.get.path, conversationId],
                  });
                  queryClient.invalidateQueries({
                    queryKey: [api.usage.get.path],
                  });
                }
              } catch (e) {
                console.error("Failed to parse SSE data:", dataStr, e);
              }
            }
          }
        }
      } catch (error) {
        console.error("Stream error:", error);
        toast({
          title: "Error",
          description: "Connection lost or failed to send message.",
          variant: "destructive",
        });
      } finally {
        setIsStreaming(false);
        setStreamingUserMessage("");
        setStreamingContent("");
      }
    },
    [conversationId, queryClient, toast]
  );

  return {
    sendMessage,
    isStreaming,
    streamingContent,
    streamingUserMessage,
  };
}
