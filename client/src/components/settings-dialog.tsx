import { useState, useEffect } from "react";
import { KeyRound, ShieldAlert } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export function SettingsDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      setAdminKey(localStorage.getItem("adminKey") || "");
    }
  }, [open]);

  const handleSave = () => {
    if (adminKey.trim()) {
      localStorage.setItem("adminKey", adminKey.trim());
      toast({
        title: "Settings Saved",
        description: "Admin key has been updated successfully.",
      });
    } else {
      localStorage.removeItem("adminKey");
      toast({
        title: "Settings Updated",
        description: "Admin key has been removed.",
      });
    }
    setOpen(false);
    window.location.reload(); // Force reload to refresh all queries and UI state
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] border-white/10 bg-background/95 backdrop-blur-xl shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl font-display">
            <KeyRound className="h-5 w-5 text-primary" />
            Access Settings
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Enter an admin key to bypass standard usage limits.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 py-4">
          <div className="grid gap-3">
            <Label htmlFor="adminKey" className="text-sm font-medium text-foreground">
              Admin Key
            </Label>
            <div className="relative">
              <Input
                id="adminKey"
                type="password"
                placeholder="Enter secret key..."
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                className="pl-10 bg-secondary/50 border-white/10 focus-visible:ring-primary/50"
              />
              <ShieldAlert className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground">
              Leave blank to run in standard user mode.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setOpen(false)} className="hover-elevate">
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-primary text-primary-foreground hover:bg-primary/90">
            Save Configuration
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
