import { useState } from "react";
import { useAdminUsers, useUpdateAdminUser, useDeleteAdminUser, useUsage } from "@/hooks/use-chat";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Shield, User, MessageSquare, Loader2, Save } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export function AdminPanel() {
  const { data: users, isLoading } = useAdminUsers();
  const { data: usage } = useUsage();
  const updateMutation = useUpdateAdminUser();
  const deleteMutation = useDeleteAdminUser();
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLimit, setEditLimit] = useState<number>(0);
  const [editRole, setEditRole] = useState<string>("");

  if (!usage?.isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-center">
        <div className="max-w-md space-y-4">
          <Shield className="w-12 h-12 text-destructive mx-auto opacity-50" />
          <h2 className="text-2xl font-bold">Access Denied</h2>
          <p className="text-muted-foreground">This area is reserved for administrators. Please enter the correct admin key in settings.</p>
        </div>
      </div>
    );
  }

  const handleEdit = (user: any) => {
    setEditingId(user.id);
    setEditLimit(user.usageLimit);
    setEditRole(user.role);
  };

  const handleSave = async (id: number) => {
    await updateMutation.mutateAsync({
      id,
      updates: { usageLimit: editLimit, role: editRole }
    });
    setEditingId(null);
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-10 bg-background">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="space-y-2">
          <h1 className="text-3xl font-display font-bold text-gradient">Admin Management</h1>
          <p className="text-muted-foreground text-sm">Monitor user activity and manage usage limits across the platform.</p>
        </header>

        <Card className="border-white/5 bg-secondary/20 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              User Directory
            </CardTitle>
            <CardDescription>Manage roles and message quotas for all identified users.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-white/5">
              <Table>
                <TableHeader className="bg-secondary/50">
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Usage (Today)</TableHead>
                    <TableHead>Limit</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users?.map((user) => (
                    <TableRow key={user.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{user.username}</span>
                          <span className="text-[10px] text-muted-foreground opacity-60">ID: {user.id}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {editingId === user.id ? (
                          <Select value={editRole} onValueChange={setEditRole}>
                            <SelectTrigger className="w-[110px] h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant={user.role === 'admin' ? "default" : "secondary"} className="capitalize">
                            {user.role}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{user.usedToday}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {editingId === user.id ? (
                          <Input
                            type="number"
                            className="w-20 h-8 text-xs"
                            value={editLimit}
                            onChange={(e) => setEditLimit(parseInt(e.target.value))}
                          />
                        ) : (
                          <span className="font-mono">{user.usageLimit}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {format(new Date(user.lastActive), "MMM d, HH:mm")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {editingId === user.id ? (
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-primary" onClick={() => handleSave(user.id)}>
                              <Save className="w-4 h-4" />
                            </Button>
                          ) : (
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-primary/20" onClick={() => handleEdit(user)}>
                              <Shield className="w-4 h-4" />
                            </Button>
                          )}
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            className="h-8 w-8 text-destructive hover:bg-destructive/20"
                            onClick={() => confirm("Delete user?") && deleteMutation.mutate(user.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
