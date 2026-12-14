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
        lineColor: "#0F3D2E",
        background: "#FFFFFF",
        width: 1.55,
        height,
        margin: 8,
        displayValue,
        fontSize: 12,
        font: "monospace",
        textMargin: 4,
      });
    } catch {
      // Fallback handled gracefully by empty SVG + accessible label
    }
  }, [value, displayValue, height]);

  return (
    <div
      className={`inline-flex max-w-full flex-col items-center rounded-xl border border-[#B8DEC9] bg-white px-3 py-2 ${className}`}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label={`Code128 barcode for ${value}`}
        className="max-w-full h-auto"
      />
    </div>
  );
}
