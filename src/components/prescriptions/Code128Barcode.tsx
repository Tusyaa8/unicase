import { useEffect, useRef } from "react";
import JsBarcode from "jsbarcode";

interface Code128BarcodeProps {
  value: string;
  className?: string;
  displayValue?: boolean;
  height?: number;
}

export function Code128Barcode({
  value,
  className = "",
  displayValue = true,
  height = 56,
}: Code128BarcodeProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !value) return;
    try {
      JsBarcode(svg, value, {
        format: "CODE128",
        lineColor: "#0B2E22",
        background: "#FFFFFF",
        width: 1.4,
        height,
        margin: 8,
        displayValue,
        fontSize: 13,
        font: "monospace",
        textMargin: 4,
      });
    } catch {
      // Fallback handled gracefully by empty SVG + accessible label
    }
  }, [value, displayValue, height]);

  return (
    <div
      className={`flex w-full sm:w-auto max-w-full min-w-0 flex-col items-center justify-center rounded-xl border-2 border-[#75B090] bg-white px-3 py-2.5 ${className}`}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label={`Code128 barcode for ${value}`}
        className="max-w-full h-auto block"
      />
    </div>
  );
}
