import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, MicOff, RotateCcw, Send, Square, Volume2, VolumeX } from "lucide-react";
import { GenerativeCardView } from "@/components/chat/GenerativeCardView";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState, SafetyNoticeBanner } from "@/components/common/States";
import { usePreferences } from "@/context/PreferencesContext";
import { apiFetch } from "@/services/api";
import type { ChatCardPayload } from "@/types";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const samplePhrases = {
  en: [
    "What medicines do I have today?",
    "Summarize my day so far",
    "I took my morning medicine",
  ],
  hi: [
    "आज मेरी कौन सी दवाई है?",
    "आज का सारांश बताएं",
    "मैंने सुबह की दवाई ले ली है",
  ],
};

export function VoiceAssistantPage() {
  const { language, setLanguage, voiceAutoSpeak, setVoiceAutoSpeak } = usePreferences();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [cards, setCards] = useState<ChatCardPayload[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const SpeechRecognitionCtor =
    typeof window !== "undefined"
      ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
          (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as
          | (new () => BrowserSpeechRecognition)
          | undefined
      : undefined;

  const speechSupported = Boolean(SpeechRecognitionCtor);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakText = (text: string, force = false) => {
    if ((!voiceAutoSpeak && !force) || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const submitVoiceQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setError(null);
    setTranscript(trimmed);
    setIsProcessing(true);
    try {
      const data = await apiFetch<{
        reply: string;
        selected_agent?: string;
        cards?: ChatCardPayload[];
      }>("/agent/chat", {
        method: "POST",
        body: JSON.stringify({ message: trimmed, language }),
      });
      setReply(data.reply);
      setSelectedAgent(data.selected_agent || null);
      setCards(data.cards || []);
      speakText(data.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voice query failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleListening = () => {
    setError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    if (!SpeechRecognitionCtor) {
      setError("Browser voice recognition is unavailable here. Please use the text box or quick phrases below.");
      return;
    }

    try {
      const rec = new SpeechRecognitionCtor();
      rec.lang = language === "hi" ? "hi-IN" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript || "";
        setTranscript(spoken);
        void submitVoiceQuery(spoken);
      };
      rec.onerror = (event) => {
        setError(
          event.error === "not-allowed"
            ? "Microphone permission was denied. Allow mic access in browser settings or type below."
            : `Voice input error: ${event.error}`,
        );
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setError("Unable to start microphone input.");
      setIsListening(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Hands-Free Support"
        title="Voice Companion"
        description="Speak naturally in English or Hindi, or type below as a fallback."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={language === "en" ? "primary" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => setLanguage("en")}
            >
              English (en-IN)
            </Button>
            <Button
              variant={language === "hi" ? "primary" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => setLanguage("hi")}
            >
              हिन्दी (hi-IN)
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setVoiceAutoSpeak(!voiceAutoSpeak)}
            >
              {voiceAutoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {voiceAutoSpeak ? "Voice Reply On" : "Muted"}
            </Button>
          </div>
        }
      />

      <SafetyNoticeBanner compact />

      {error && <ErrorState title="Voice notice" message={error} />}

      <Card className="text-center py-10 shadow-elevated bg-gradient-to-b from-card to-[#F6F2EA]/70">
        <CardContent className="flex flex-col items-center space-y-6">
          <Badge variant={speechSupported ? "success" : "warning"}>
            {speechSupported ? "Browser Microphone Ready" : "Speech API Not Supported — Text Fallback Active"}
          </Badge>

          <div className="relative flex items-center justify-center py-3">
            <span
              className={`absolute h-44 w-44 rounded-full border-2 border-primary/15 ${
                isListening ? "animate-ping" : ""
              }`}
            />
            <span className="absolute h-38 w-38 rounded-full bg-secondary/70" />
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              animate={isListening ? { scale: [1, 1.07, 1] } : { scale: 1 }}
              transition={isListening ? { repeat: Infinity, duration: 1.4 } : undefined}
              onClick={toggleListening}
              className={`relative z-10 flex h-32 w-32 items-center justify-center rounded-full shadow-elevated transition-colors ${
                isListening
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-primary text-primary-foreground"
              }`}
              aria-label={isListening ? "Stop listening" : "Start speaking"}
            >
              {isListening ? <MicOff className="h-12 w-12" /> : <Mic className="h-12 w-12" />}
            </motion.button>
          </div>

          <div>
            <p className="font-serif text-2xl font-semibold text-foreground">
              {isListening
                ? "Listening... Speak clearly now"
                : isProcessing
                  ? "Processing your request..."
                  : "Tap the microphone to speak"}
            </p>
            {transcript && (
              <p className="mt-2 text-base text-muted-foreground">
                You said: <strong>&ldquo;{transcript}&rdquo;</strong>
              </p>
            )}
          </div>

          {reply && (
            <div className="max-w-xl w-full rounded-2xl border border-border bg-card p-5 text-left shadow-soft space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Suraksha Replied {selectedAgent ? `· ${selectedAgent}` : ""}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => speakText(reply, true)}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay
                  </Button>
                  <Button variant="ghost" size="sm" onClick={stopSpeaking}>
                    <Square className="h-3.5 w-3.5" />
                    Stop Audio
                  </Button>
                </div>
              </div>
              <p className="text-base text-foreground leading-relaxed">{reply}</p>
              {cards.map((c, idx) => (
                <GenerativeCardView key={idx} card={c} />
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitVoiceQuery(transcript);
            }}
            className="flex w-full max-w-xl gap-2 pt-2"
          >
            <Input
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Text fallback: type your question or command here..."
            />
            <Button type="submit" size="lg" loading={isProcessing}>
              <Send className="h-4 w-4" />
              Send
            </Button>
          </form>

          <div className="flex flex-wrap justify-center gap-2 max-w-xl">
            {samplePhrases[language].map((phrase) => (
              <Button
                key={phrase}
                variant="secondary"
                size="sm"
                className="rounded-full"
                onClick={() => void submitVoiceQuery(phrase)}
              >
                {phrase}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Voice Tips</CardTitle>
          <CardDescription>
            Try saying &ldquo;What medicines do I have today?&rdquo; or &ldquo;Remind me to drink water at 4 PM&rdquo;.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
