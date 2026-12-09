import React, { createContext, useContext, useEffect, useState } from "react";
import type { LanguageCode } from "@/types";

interface PreferencesContextValue {
  largeText: boolean;
  setLargeText: (value: boolean) => void;
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  voiceAutoSpeak: boolean;
  setVoiceAutoSpeak: (value: boolean) => void;
}

const PREFS_KEY = "suraksha_preferences";

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? Boolean(JSON.parse(raw).largeText) : false;
    } catch {
      return false;
    }
  });

  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw && JSON.parse(raw).language === "hi" ? "hi" : "en";
    } catch {
      return "en";
    }
  });

  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? JSON.parse(raw).voiceAutoSpeak !== false : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ largeText, language, voiceAutoSpeak }));
    document.documentElement.style.fontSize = largeText ? "18px" : "16px";
  }, [largeText, language, voiceAutoSpeak]);

  return (
    <PreferencesContext.Provider
      value={{ largeText, setLargeText, language, setLanguage, voiceAutoSpeak, setVoiceAutoSpeak }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside PreferencesProvider");
  }
  return ctx;
}
