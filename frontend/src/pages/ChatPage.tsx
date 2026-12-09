import { useRef, useState } from "react";
import {
  Activity,
  Bot,
  Check,
  Mic,
  Send,
  ShieldAlert,
  Square,
  User as UserIcon,
  X,
} from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/common/Card";
import { Input } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState, SafetyNoticeBanner } from "@/components/common/States";
import { usePreferences } from "@/context/PreferencesContext";
import { apiFetch, getApiBaseUrl, getAuthToken } from "@/services/api";
import type { AgentStepEvent, ChatMessage } from "@/types";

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
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveSteps, setLiveSteps] = useState<AgentStepEvent[]>([]);
  const abortRef = useRef<AbortController | null>(null);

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
        title="Suraksha AI Companion"
        description="Ask about routines, log confirmed medicines, request summaries, or raise a safety alert."
      />

      <SafetyNoticeBanner compact />

      {error && (
        <ErrorState
          title="Companion message interrupted"
          message={error}
          onRetry={() => setError(null)}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Conversation Column */}
        <Card className="lg:col-span-8 flex flex-col min-h-[540px]">
          <CardHeader className="border-b border-border py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                Conversation {conversationId ? `· ${conversationId.slice(0, 8)}` : ""}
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
            <div className="flex-1 space-y-4 overflow-y-auto max-h-[420px] pr-1">
              {messages.length === 0 ? (
                <div className="py-10 text-center space-y-4">
                  <p className="text-base text-muted-foreground">
                    Try one of these everyday prompts or type your own message below:
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {prompts.map((prompt) => (
                      <Button
                        key={prompt}
                        variant="secondary"
                        size="sm"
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
                      <div className="h-9 w-9 shrink-0 rounded-full bg-secondary text-primary flex items-center justify-center">
                        <Bot className="h-5 w-5" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 space-y-3 ${
                        msg.role === "user"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      <p className="text-base whitespace-pre-wrap leading-relaxed">
                        {msg.content || (isStreaming && msg.role === "assistant" ? "Thinking..." : "")}
                      </p>

                      {/* Generative UI Cards */}
                      {msg.cards &&
                        msg.cards.map((card, idx) => (
                          <div key={idx} className="rounded-xl border border-border bg-card p-3 text-foreground">
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                              {card.type} · {card.title}
                            </p>
                            <pre className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap">
                              {JSON.stringify(card.data, null, 2)}
                            </pre>
                          </div>
                        ))}

                      {/* Human-in-the-Loop Approval Card */}
                      {msg.approval && (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase">Approval Required</span>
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
                      <div className="h-9 w-9 shrink-0 rounded-full bg-primary/15 text-primary flex items-center justify-center">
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
              className="flex items-center gap-2 pt-3 border-t border-border"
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
              />
              <Button type="submit" size="lg" disabled={isStreaming || !input.trim()}>
                <Send className="h-5 w-5" />
                <span className="sr-only">Send</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Agent Transparency Panel */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-border py-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Agent Execution Trace
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {liveSteps.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Live agent routing, tool calls, and guardrail checks appear here transparently as you chat.
              </p>
            ) : (
              liveSteps.map((step, i) => (
                <div key={i} className="rounded-xl border border-border p-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary">
                      Step {step.step} · {step.agent}
                    </span>
                    <Badge variant={step.status === "error" || step.status === "blocked" ? "danger" : "default"}>
                      {step.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-foreground">{step.action}</p>
                  {step.tool && <p className="text-xs text-muted-foreground">Tool: {step.tool}</p>}
                  {step.detail && <p className="text-xs text-muted-foreground">{step.detail}</p>}
                </div>
              ))
            )}
            <div className="pt-2 border-t border-border text-xs text-muted-foreground flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>Voice hands-free mode is available on the Voice Helper tab (<Mic className="inline h-3 w-3" />).</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
