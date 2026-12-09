import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Bot,
  Check,
  MessageSquarePlus,
  Mic,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  User as UserIcon,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { GenerativeCardView } from "@/components/chat/GenerativeCardView";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/common/Card";
import { Input } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState, SafetyNoticeBanner } from "@/components/common/States";
import { usePreferences } from "@/context/PreferencesContext";
import { apiFetch, getApiBaseUrl, getAuthToken } from "@/services/api";
import type { AgentStepEvent, ChatMessage, Conversation } from "@/types";

const quickPromptsEn = [
  "What are my medicines today?",
  "Add a 6:00 PM evening walk routine",
  "I took my morning medicine",
  "Summarize my day so far",
];

const quickPromptsHi = [
  "आज मेरी कौन सी दवाई है?",
  "शाम 6 बजे टहलने की दिनचर्या जोड़ें",
  "मैंने सुबह की दवाई ले ली है",
  "आज का सारांश बताएं",
];

export function ChatPage() {
  const { language } = usePreferences();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveSteps, setLiveSteps] = useState<AgentStepEvent[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const conversationsQuery = useQuery({
    queryKey: ["agent-conversations"],
    queryFn: () => apiFetch<Conversation[]>("/agent/conversations"),
    retry: false,
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const loadConversation = async (convId: string) => {
    setError(null);
    try {
      const history = await apiFetch<ChatMessage[]>(`/agent/conversations/${convId}/messages`);
      setConversationId(convId);
      setMessages(history);
      const lastAssistant = [...history].reverse().find((m) => m.role === "assistant");
      setLiveSteps(lastAssistant?.steps || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load conversation history.");
    }
  };

  const startNewChat = () => {
    stopGeneration();
    setConversationId(null);
    setMessages([]);
    setLiveSteps([]);
    setError(null);
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    setInput("");
    setLiveSteps([]);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    const assistantId = `assistant-${Date.now()}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      created_at: new Date().toISOString(),
      steps: [],
      cards: [],
    };

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const token = getAuthToken();
      const response = await fetch(`${getApiBaseUrl()}/agent/chat/stream`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          message: trimmed,
          conversation_id: conversationId,
          language,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error(`Agent stream failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const rawEvent of events) {
          const dataLine = rawEvent
            .split("\n")
            .find((line) => line.startsWith("data:"));
          if (!dataLine) continue;

          const payload = JSON.parse(dataLine.slice(5).trim()) as {
            type: string;
            conversation_id?: string;
            token?: string;
            step?: AgentStepEvent;
            card?: NonNullable<ChatMessage["cards"]>[number];
            approval?: ChatMessage["approval"];
            error?: string;
          };

          if (payload.conversation_id) {
            setConversationId(payload.conversation_id);
          }

          if (payload.type === "step" && payload.step) {
            const stepItem = payload.step;
            setLiveSteps((prev) => [...prev, stepItem]);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, steps: [...(m.steps || []), stepItem] } : m,
              ),
            );
          } else if (payload.type === "token" && payload.token) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + payload.token } : m,
              ),
            );
          } else if (payload.type === "card" && payload.card) {
            const cardItem = payload.card;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, cards: [...(m.cards || []), cardItem] } : m,
              ),
            );
          } else if (payload.type === "approval" && payload.approval) {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, approval: payload.approval } : m)),
            );
          } else if (payload.type === "error" && payload.error) {
            setError(payload.error);
          }
        }
      }
      void queryClient.invalidateQueries({ queryKey: ["agent-conversations"] });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(err instanceof Error ? err.message : "Could not reach AI companion.");
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleApproval = async (approvalId: string, decision: "approve" | "reject") => {
    try {
      const updated = await apiFetch<NonNullable<ChatMessage["approval"]>>(
        `/approvals/${approvalId}/${decision}`,
        { method: "POST" },
      );
      setMessages((prev) =>
        prev.map((m) => (m.approval?.id === approvalId ? { ...m, approval: updated } : m)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval action failed.");
    }
  };

  const prompts = language === "hi" ? quickPromptsHi : quickPromptsEn;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Multi-Agent Workspace"
        title="Suraksha AI Companion"
        description="Ask about routines, log confirmed medicines, request summaries, or raise a safety alert."
        actions={
          <Button variant="outline" size="sm" onClick={startNewChat}>
            <MessageSquarePlus className="h-4 w-4" />
            New Chat
          </Button>
        }
      />

      <SafetyNoticeBanner compact />

      {error && (
        <ErrorState
          title="Companion message interrupted"
          message={error}
          onRetry={() => setError(null)}
        />
      )}

      {conversationsQuery.data && conversationsQuery.data.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Recent Chats:
          </span>
          {conversationsQuery.data.slice(0, 5).map((conv) => (
            <Button
              key={conv.id}
              variant={conv.id === conversationId ? "primary" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => void loadConversation(conv.id)}
            >
              {conv.title.slice(0, 28)}
            </Button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 flex flex-col min-h-[560px] shadow-elevated overflow-hidden">
          <CardHeader className="border-b border-border/80 bg-[#F4EFE6]/60 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-lg flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Bot className="h-4 w-4" />
                </span>
                <span>
                  Conversation{" "}
                  {conversationId && (
                    <span className="font-mono text-xs text-muted-foreground">
                      · {conversationId.slice(0, 8)}
                    </span>
                  )}
                </span>
              </CardTitle>
              {isStreaming && (
                <Button variant="danger" size="sm" onClick={stopGeneration}>
                  <Square className="h-3.5 w-3.5" />
                  Stop Generation
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex-1 flex flex-col justify-between p-4 sm:p-6 space-y-4">
            <div className="flex-1 space-y-4 overflow-y-auto max-h-[430px] pr-1">
              {messages.length === 0 ? (
                <div className="py-12 text-center space-y-5">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-serif text-xl font-semibold text-foreground">
                      How can I support you today?
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Tap a quick prompt below or type your message in English or हिन्दी.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    {prompts.map((prompt) => (
                      <Button
                        key={prompt}
                        variant="secondary"
                        size="sm"
                        className="rounded-full"
                        onClick={() => void sendMessage(prompt)}
                      >
                        {prompt}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="h-9 w-9 shrink-0 rounded-xl bg-secondary text-primary flex items-center justify-center border border-primary/15">
                        <Bot className="h-5 w-5" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3.5 space-y-3 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "bg-[#F6F2EA] border border-border text-foreground"
                      }`}
                    >
                      <p className="text-base whitespace-pre-wrap leading-relaxed">
                        {msg.content || (isStreaming && msg.role === "assistant" ? "Thinking..." : "")}
                      </p>

                      {msg.cards &&
                        msg.cards.map((card, idx) => <GenerativeCardView key={idx} card={card} />)}

                      {msg.approval && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider">
                              Approval Required
                            </span>
                            <Badge variant="warning">{msg.approval.status}</Badge>
                          </div>
                          <p className="text-sm font-medium">{msg.approval.summary}</p>
                          {msg.approval.status === "pending" && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                onClick={() => void handleApproval(msg.approval!.id, "approve")}
                              >
                                <Check className="h-4 w-4" /> Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void handleApproval(msg.approval!.id, "reject")}
                              >
                                <X className="h-4 w-4" /> Cancel
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {msg.role === "user" && (
                      <div className="h-9 w-9 shrink-0 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                        <UserIcon className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2.5 pt-3 border-t border-border/80"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  language === "hi"
                    ? "अपना संदेश लिखें..."
                    : "Ask Suraksha about routines, medicines, or help..."
                }
                disabled={isStreaming}
                className="rounded-xl"
              />
              <Button type="submit" size="lg" disabled={isStreaming || !input.trim()}>
                <Send className="h-5 w-5" />
                <span className="sr-only">Send</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Agent Pipeline Trace */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-border/80 bg-[#F4EFE6]/60 py-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Agent Execution Trace
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            {liveSteps.length === 0 ? (
              <p className="text-sm text-muted-foreground leading-relaxed">
                Live agent routing, tool calls, and guardrail checks appear here transparently as you chat.
              </p>
            ) : (
              <div className="relative space-y-3 pl-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-px before:bg-border">
                {liveSteps.map((step, i) => (
                  <div key={i} className="relative rounded-2xl border border-border bg-background/80 p-3.5 space-y-1">
                    <span className="absolute -left-[15px] top-4 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-card" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">
                        Step {step.step} · {step.agent}
                      </span>
                      <Badge variant={step.status === "error" || step.status === "blocked" ? "danger" : "default"}>
                        {step.status}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground">{step.action}</p>
                    {step.tool && (
                      <p className="text-xs font-mono text-muted-foreground">Tool: {step.tool}</p>
                    )}
                    {step.detail && <p className="text-xs text-muted-foreground">{step.detail}</p>}
                  </div>
                ))}
              </div>
            )}
            <div className="pt-3 border-t border-border text-xs text-muted-foreground flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Need hands-free speaking?{" "}
                <Link to="/voice" className="font-semibold text-primary hover:underline">
                  Open Voice Helper (<Mic className="inline h-3 w-3" />)
                </Link>
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
