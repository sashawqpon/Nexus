import { useState, useEffect } from "react";
import { Plus, MessageSquare, Settings, Trash2, Zap, ShieldCheck, LogOut, User as UserIcon, Bell } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useConversations, useCreateConversation, useDeleteConversation, useUsage } from "@/hooks/use-chat";
import { format } from "date-fns";
import { SettingsDialog } from "./settings-dialog";
import { ContactUsDialog } from "./contact-us-dialog";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { data: conversations = [], isLoading } = useConversations();
  const createMutation = useCreateConversation();
  const deleteMutation = useDeleteConversation();
  const { data: usage, refetch: refetchUsage } = useUsage();
  const { user, logoutMutation } = useAuth();

  useEffect(() => {
    refetchUsage();
  }, [location, refetchUsage]);

  const handleCreate = async () => {
    try {
      const newChat = await createMutation.mutateAsync("New Conversation");
      setLocation(`/c/${newChat.id}`);
    } catch (e) {
      // Error handled by mutation
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Delete this conversation?")) {
      await deleteMutation.mutateAsync(id);
      if (location === `/c/${id}`) {
        setLocation("/");
      }
    }
  };

  const usagePercent = usage && usage.limit > 0 ? (usage.used / usage.limit) * 100 : 0;

  return (
    <Sidebar className="border-r border-border/50 bg-sidebar">
      <SidebarHeader className="p-4 bg-sidebar/80 backdrop-blur sticky top-0 z-20 border-b border-border/10">
        <div className="flex items-center gap-2 mb-4 px-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <Zap className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-display font-bold text-gradient">Nexus AI</span>
        </div>
        <Button
          onClick={handleCreate}
          disabled={createMutation.isPending}
          className="w-full justify-start gap-2 bg-primary text-primary-foreground hover:bg-primary/90 border border-white/5 shadow-md hover-elevate active-elevate-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          {createMutation.isPending ? "Creating..." : "New Chat"}
        </Button>
      </SidebarHeader>

      <SidebarContent className="px-0 overflow-hidden flex flex-col">
        <ScrollArea className="flex-1">
          <SidebarGroup className="px-2">
            <SidebarGroupLabel className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-2 py-3">
              Recent Conversations
            </SidebarGroupLabel>
            <SidebarGroupContent>
              {isLoading ? (
                <div className="px-4 py-3 text-sm text-muted-foreground flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
                  Loading...
                </div>
              ) : conversations.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground italic">
                  No conversations yet.
                </div>
              ) : (
                <SidebarMenu>
                  {conversations.map((chat) => {
                    const isActive = location === `/c/${chat.id}`;
                    return (
                      <SidebarMenuItem key={chat.id}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          className="group relative transition-all"
                        >
                          <Link href={`/c/${chat.id}`}>
                            <MessageSquare className="w-4 h-4 mr-2 text-muted-foreground group-hover:text-foreground transition-colors" />
                            <div className="flex flex-col flex-1 overflow-hidden">
                              <span className="truncate text-sm font-medium">
                                {chat.title || "New Chat"}
                              </span>
                              <span className="text-[10px] text-muted-foreground opacity-60">
                                {format(new Date(chat.createdAt), "MMM d, yyyy")}
                              </span>
                            </div>
                            <button
                              onClick={(e) => handleDelete(e, chat.id)}
                              className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-destructive/20 text-muted-foreground hover:text-destructive rounded-md transition-all absolute right-2"
                              aria-label="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              )}
            </SidebarGroupContent>
          </SidebarGroup>
        </ScrollArea>
      </SidebarContent>

      <SidebarSeparator className="bg-border/50" />
      
      <SidebarFooter className="p-4 space-y-2 bg-sidebar/80 backdrop-blur sticky bottom-0 border-t border-border/10">
        <Button 
          asChild 
          variant="ghost" 
          className={`w-full justify-start gap-2 hover-elevate ${location === '/notifications' ? 'bg-secondary' : 'text-muted-foreground'}`}
        >
          <Link href="/notifications">
            <Bell className="w-4 h-4 text-primary" />
            Notifications
          </Link>
        </Button>

        {usage && usage.isAdmin && (
          <Button 
            asChild 
            variant="ghost" 
            className={`w-full justify-start gap-2 hover-elevate ${location === '/admin' ? 'bg-secondary' : 'text-muted-foreground'}`}
          >
            <Link href="/admin">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Admin Panel
            </Link>
          </Button>
        )}

        <ContactUsDialog />

        {usage && (
          <div className="space-y-2 px-2 pb-2">
            <div className="flex justify-between items-center text-[10px] uppercase tracking-wider">
              <span className="text-muted-foreground font-semibold">Usage Limits</span>
              <span className="text-foreground font-mono font-bold">
                {usage.isUnlimited ? "Unlimited" : `${usage.used} / ${usage.limit}`}
              </span>
            </div>
            {!usage.isUnlimited && (
              <Progress value={usagePercent} className="h-1 bg-secondary overflow-hidden" indicatorClassName="bg-primary" />
            )}
          </div>
        )}
        
        <SettingsDialog>
          <Button variant="ghost" className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground hover-elevate h-9 text-sm">
            <Settings className="w-4 h-4" />
            Settings
          </Button>
        </SettingsDialog>

        <SidebarSeparator className="my-2" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="w-full justify-start gap-2 px-2 hover:bg-secondary/50">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                <UserIcon className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className="flex-1 text-left truncate text-sm font-medium">
                {user?.username}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[calc(var(--sidebar-width)-2rem)]">
            <DropdownMenuItem 
              className="text-destructive focus:text-destructive cursor-pointer"
              onClick={() => logoutMutation.mutate()}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
