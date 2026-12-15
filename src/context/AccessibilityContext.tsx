import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type TextSizeStep = "sm" | "md" | "lg";

const TEXT_SIZE_STORAGE_KEY = "unicase_text_size";
const HIGH_CONTRAST_STORAGE_KEY = "unicase_high_contrast";

const TEXT_SIZE_PX: Record<TextSizeStep, number> = {
  sm: 18,
  md: 20,
  lg: 24,
};

interface AccessibilityContextValue {
  textSize: TextSizeStep;
  setTextSize: (step: TextSizeStep) => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  toggleHighContrast: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(
  undefined
);

function readStoredTextSize(): TextSizeStep {
  if (typeof window === "undefined") return "md";
  try {
    const raw = window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    if (raw === "sm" || raw === "md" || raw === "lg") return raw;
  } catch {
    // Ignore storage access failures
  }
  return "md";
}

function readStoredHighContrast(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(HIGH_CONTRAST_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [textSize, setTextSizeState] = useState<TextSizeStep>(readStoredTextSize);
  const [highContrast, setHighContrastState] = useState<boolean>(
    readStoredHighContrast
  );

  useEffect(() => {
    const px = TEXT_SIZE_PX[textSize];
    document.documentElement.style.fontSize = `${px}px`;
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, textSize);
    } catch {
      // Ignore storage access failures
    }
  }, [textSize]);

  useEffect(() => {
    document.documentElement.classList.toggle("high-contrast", highContrast);
    try {
      window.localStorage.setItem(
        HIGH_CONTRAST_STORAGE_KEY,
        highContrast ? "true" : "false"
      );
    } catch {
      // Ignore storage access failures
    }
  }, [highContrast]);

  const setTextSize = useCallback((step: TextSizeStep) => {
    setTextSizeState(step);
  }, []);

  const setHighContrast = useCallback((enabled: boolean) => {
    setHighContrastState(enabled);
  }, []);

  const toggleHighContrast = useCallback(() => {
    setHighContrastState((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      textSize,
      setTextSize,
      highContrast,
      setHighContrast,
      toggleHighContrast,
    }),
    [textSize, setTextSize, highContrast, setHighContrast, toggleHighContrast]
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error(
      "useAccessibility must be used within an AccessibilityProvider"
    );
  }
  return ctx;
}
