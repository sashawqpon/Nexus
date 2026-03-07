import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, AlertTriangle, MessageSquare, Info } from "lucide-react";
import { format } from "date-fns";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface Notification {
  id: number;
  content: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export function Notifications() {
  const { data: notifs = [] } = useQuery({
    queryKey: ["/api/notifications"],
    queryFn: async () => {
      const res = await fetch("/api/notifications");
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return res.json() as Promise<Notification[]>;
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("POST", `/api/notifications/${id}/read`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const getIcon = (type: string) => {
    switch (type) {
      case "ban":
        return <AlertTriangle className="w-5 h-5 text-destructive" />;
      case "admin":
        return <MessageSquare className="w-5 h-5 text-primary" />;
      default:
        return <Info className="w-5 h-5 text-muted-foreground" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 md:p-10 bg-background overflow-y-auto">
      <div className="max-w-2xl w-full mx-auto space-y-4">
        <div className="flex items-center gap-2 mb-6">
          <Bell className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold">Notifications</h1>
        </div>

        {notifs.length === 0 ? (
          <Card className="border-white/5 bg-secondary/20">
            <CardContent className="pt-8 pb-8 text-center text-muted-foreground">
              No notifications yet. You're all caught up!
            </CardContent>
          </Card>
        ) : (
          notifs.map((notif) => (
            <Card
              key={notif.id}
              className={`border-white/5 transition-colors ${notif.read ? "bg-secondary/10" : "bg-secondary/30"}`}
            >
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <div className="mt-1">{getIcon(notif.type)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground break-words">{notif.content}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {format(new Date(notif.createdAt), "MMM d, yyyy h:mm a")}
                      </p>
                    </div>
                  </div>
                  {!notif.read && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markReadMutation.mutate(notif.id)}
                      disabled={markReadMutation.isPending}
                    >
                      Mark as read
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
