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

const TEXT_SIZE_PX: Record<TextSizeStep, number> = {
  sm: 18,
  md: 20,
  lg: 24,
};

interface AccessibilityContextValue {
  textSize: TextSizeStep;
  setTextSize: (step: TextSizeStep) => void;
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

export function AccessibilityProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [textSize, setTextSizeState] = useState<TextSizeStep>(readStoredTextSize);

  useEffect(() => {
    const px = TEXT_SIZE_PX[textSize];
    document.documentElement.style.fontSize = `${px}px`;
    document.documentElement.classList.remove("high-contrast");
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, textSize);
    } catch {
      // Ignore storage access failures
    }
  }, [textSize]);

  const setTextSize = useCallback((step: TextSizeStep) => {
    setTextSizeState(step);
  }, []);

  const value = useMemo(
    () => ({
      textSize,
      setTextSize,
    }),
    [textSize, setTextSize]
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
