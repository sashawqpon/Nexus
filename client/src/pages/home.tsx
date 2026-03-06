import { Bot, Sparkles, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreateConversation } from "@/hooks/use-chat";
import { useLocation } from "wouter";

export function Home() {
  const [, setLocation] = useLocation();
  const createMutation = useCreateConversation();

  const handleStart = async () => {
    try {
      const newChat = await createMutation.mutateAsync("New Conversation");
      setLocation(`/c/${newChat.id}`);
    } catch (e) {
      // Error handled by hook
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center relative overflow-hidden bg-background">
      {/* Decorative background elements */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-accent/20 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-2xl w-full px-6 py-12 flex flex-col items-center text-center z-10 animate-in-slide">
        <div className="w-20 h-20 mb-8 rounded-2xl bg-secondary/80 border border-white/10 flex items-center justify-center shadow-2xl shadow-black/50 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent rounded-2xl" />
          <Bot className="w-10 h-10 text-primary relative z-10" />
        </div>

        <h1 className="text-4xl md:text-5xl font-display font-bold mb-4 text-gradient">
          Welcome to Nexus AI
        </h1>
        <p className="text-lg text-muted-foreground mb-12 max-w-lg leading-relaxed">
          Your intelligent assistant for code, writing, and problem-solving. Experience real-time responses with a premium interface.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12 w-full">
          {[
            { icon: Zap, title: "Lightning Fast", desc: "Real-time streaming responses" },
            { icon: Shield, title: "Secure", desc: "Private sessions with optional admin keys" },
            { icon: Sparkles, title: "Intelligent", desc: "Powered by advanced models" }
          ].map((feature, i) => (
            <div key={i} className="bg-secondary/30 border border-white/5 p-5 rounded-xl flex flex-col items-center text-center hover:bg-secondary/50 transition-colors">
              <feature.icon className="w-6 h-6 text-primary mb-3 opacity-80" />
              <h3 className="font-semibold text-foreground mb-1 text-sm">{feature.title}</h3>
              <p className="text-xs text-muted-foreground">{feature.desc}</p>
            </div>
          ))}
        </div>

        <Button
          size="lg"
          onClick={handleStart}
          disabled={createMutation.isPending}
          className="rounded-full px-8 py-6 text-lg font-medium bg-primary text-primary-foreground hover:bg-primary/90 shadow-xl shadow-primary/20 hover:-translate-y-0.5 transition-all duration-300"
        >
          {createMutation.isPending ? "Initializing..." : "Start a New Conversation"}
        </Button>
      </div>
    </div>
  );
}
