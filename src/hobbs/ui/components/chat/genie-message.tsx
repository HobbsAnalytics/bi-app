import { useState } from "react";
import { ThumbsUp, ThumbsDown, Code, ChevronDown, ChevronUp, TableIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { GenieQueryResult } from "./genie-query-result";
import type { GenieMessageOut, GenieQueryResultOut } from "@/lib/api";
import { genieGetQueryResult } from "@/lib/api";

interface GenieMessageProps {
  message: GenieMessageOut;
  isUser: boolean;
  onFeedback?: (rating: "POSITIVE" | "NEGATIVE") => void;
  feedbackSent?: boolean;
}

export function GenieMessage({ message, isUser, onFeedback, feedbackSent }: GenieMessageProps) {
  const [showSql, setShowSql] = useState(false);
  const [queryResult, setQueryResult] = useState<GenieQueryResultOut | null>(null);
  const [loadingResult, setLoadingResult] = useState(false);

  const textAttachment = message.attachments?.find((a) => a.text_content);
  const queryAttachment = message.attachments?.find((a) => a.query_sql);

  const handleLoadQueryResult = async () => {
    if (loadingResult || queryResult) return;
    setLoadingResult(true);
    try {
      const result = await genieGetQueryResult({
        conversation_id: message.conversation_id,
        message_id: message.message_id,
      });
      setQueryResult(result.data);
    } catch (err) {
      console.error("Failed to load query result:", err);
    } finally {
      setLoadingResult(false);
    }
  };

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] space-y-2", isUser ? "items-end" : "items-start")}>
        <Card
          className={cn(
            "border",
            isUser
              ? "bg-primary text-primary-foreground"
              : "bg-muted/50"
          )}
        >
          <CardContent className="p-3 space-y-3">
            {/* Main content */}
            <p className="text-sm whitespace-pre-wrap">{message.content}</p>

            {/* Text attachment */}
            {textAttachment?.text_content && (
              <p className="text-sm whitespace-pre-wrap">{textAttachment.text_content}</p>
            )}

            {/* Query attachment */}
            {queryAttachment && (
              <div className="space-y-2">
                {queryAttachment.query_description && (
                  <p className="text-sm italic text-muted-foreground">
                    {queryAttachment.query_description}
                  </p>
                )}

                {/* SQL toggle */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => setShowSql(!showSql)}
                >
                  <Code className="h-3 w-3" />
                  SQL
                  {showSql ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                </Button>

                {showSql && queryAttachment.query_sql && (
                  <pre className="bg-background/50 rounded p-2 text-xs overflow-x-auto font-mono">
                    {queryAttachment.query_sql}
                  </pre>
                )}

                {/* Load query result button */}
                {!queryResult && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={handleLoadQueryResult}
                    disabled={loadingResult}
                  >
                    {loadingResult ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <TableIcon className="h-3 w-3" />
                    )}
                    {loadingResult ? "Loading..." : "View Results"}
                  </Button>
                )}

                {/* Query result table */}
                {queryResult && (
                  <GenieQueryResult
                    columns={queryResult.columns}
                    rows={queryResult.rows}
                  />
                )}
              </div>
            )}

            {/* Error */}
            {message.error && (
              <Badge variant="destructive" className="text-xs">
                Error: {message.error}
              </Badge>
            )}
          </CardContent>
        </Card>

        {/* Feedback buttons (only for Genie responses) */}
        {!isUser && onFeedback && (
          <div className="flex gap-1 px-1">
            {feedbackSent ? (
              <span className="text-xs text-muted-foreground">Thanks for feedback!</span>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => onFeedback("POSITIVE")}
                >
                  <ThumbsUp className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={() => onFeedback("NEGATIVE")}
                >
                  <ThumbsDown className="h-3 w-3" />
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
