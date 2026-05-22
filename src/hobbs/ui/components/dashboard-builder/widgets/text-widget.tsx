import type { WidgetConfig } from "../types";

interface TextWidgetProps {
  widget: WidgetConfig;
}

export function TextWidget({ widget }: TextWidgetProps) {
  return (
    <div className="p-4 h-full overflow-auto">
      <div className="prose prose-sm dark:prose-invert max-w-none">
        {widget.text_content || "Enter your text in the configuration panel"}
      </div>
    </div>
  );
}
