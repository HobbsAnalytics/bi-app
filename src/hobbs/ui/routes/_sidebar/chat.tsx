import { createFileRoute, Link } from "@tanstack/react-router";
import { QueryErrorResetBoundary } from "@tanstack/react-query";
import { ErrorBoundary } from "react-error-boundary";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, MessageSquare } from "lucide-react";
import { GenieChat } from "@/components/chat/genie-chat";

export const Route = createFileRoute("/_sidebar/chat")({
  component: () => <ChatPage />,
});

function ChatPage() {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary
          onReset={reset}
          fallbackRender={({ resetErrorBoundary }) => (
            <Card className="border-destructive/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  Chat Error
                </CardTitle>
                <CardDescription>
                  There was an error with the chat. Make sure the backend is
                  running and the Genie space is configured correctly.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button variant="outline" onClick={resetErrorBoundary}>
                  Try Again
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/">Go Home</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        >
          <div className="flex flex-col h-[calc(100vh-8rem)]">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="h-6 w-6" />
              <h1 className="text-2xl font-bold">Genie Chat</h1>
            </div>
            <Card className="flex-1 border-primary/20 overflow-hidden">
              <GenieChat />
            </Card>
          </div>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
