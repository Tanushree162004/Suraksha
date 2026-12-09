import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Mic, MicOff, Send, Volume2, VolumeX } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/common/Card";
import { Input } from "@/components/common/FormControls";
import { PageHeader } from "@/components/common/PageHeader";
import { ErrorState } from "@/components/common/States";
import { usePreferences } from "@/context/PreferencesContext";
import { apiFetch } from "@/services/api";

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

export function VoiceAssistantPage() {
  const { language, setLanguage, voiceAutoSpeak, setVoiceAutoSpeak } = usePreferences();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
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

  const speakText = (text: string) => {
    if (!voiceAutoSpeak || typeof window === "undefined" || !("speechSynthesis" in window)) return;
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
    setIsProcessing(true);
    try {
      const data = await apiFetch<{ reply: string }>("/agent/chat", {
        method: "POST",
        body: JSON.stringify({ message: trimmed, language }),
      });
      setReply(data.reply);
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
      setError("Browser voice recognition is unavailable here. Please use the text box below.");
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
        title="Voice Companion"
        description="Speak naturally in English or Hindi, or type below as a fallback."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={language === "en" ? "primary" : "outline"}
              size="sm"
              onClick={() => setLanguage("en")}
            >
              English (en-IN)
            </Button>
            <Button
              variant={language === "hi" ? "primary" : "outline"}
              size="sm"
              onClick={() => setLanguage("hi")}
            >
              हिन्दी (hi-IN)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVoiceAutoSpeak(!voiceAutoSpeak)}
            >
              {voiceAutoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              {voiceAutoSpeak ? "Voice Reply On" : "Muted"}
            </Button>
          </div>
        }
      />

      {error && <ErrorState title="Voice notice" message={error} />}

      <Card className="text-center py-8">
        <CardContent className="flex flex-col items-center space-y-6">
          <Badge variant={speechSupported ? "success" : "warning"}>
            {speechSupported ? "Browser Microphone Ready" : "Speech API Not Supported — Text Fallback Active"}
          </Badge>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            animate={isListening ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={isListening ? { repeat: Infinity, duration: 1.4 } : undefined}
            onClick={toggleListening}
            className={`flex h-32 w-32 items-center justify-center rounded-full shadow-lg transition-colors ${
              isListening
                ? "bg-destructive text-destructive-foreground"
                : "bg-primary text-primary-foreground"
            }`}
            aria-label={isListening ? "Stop listening" : "Start speaking"}
          >
            {isListening ? <MicOff className="h-12 w-12" /> : <Mic className="h-12 w-12" />}
          </motion.button>

          <div>
            <p className="text-xl font-semibold text-foreground">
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
            <div className="max-w-xl w-full rounded-2xl border border-border bg-secondary/40 p-5 text-left">
              <p className="text-xs font-semibold uppercase text-primary mb-1">Suraksha Replied</p>
              <p className="text-base text-foreground leading-relaxed">{reply}</p>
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
