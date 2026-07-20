import { useSearch } from "wouter";
import { Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { login } from "@/lib/auth";

const ERROR_MESSAGES: Record<string, string> = {
  oauth: "Sign-in failed. Please try again.",
  unverified: "Your Google email is not verified. Please verify it and try again.",
};

export default function LoginPage() {
  const search = useSearch();
  const errorCode = new URLSearchParams(search).get("error");
  const errorMessage = errorCode ? ERROR_MESSAGES[errorCode] ?? "Something went wrong." : null;

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center shadow-md mb-4">
            <Receipt className="h-6 w-6 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">CardTrack</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Track your credit card bills and never miss a due date.
          </p>
        </div>

        {errorMessage && (
          <div className="mt-6 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}

        <Button className="mt-8 w-full" size="lg" onClick={() => login()}>
          <GoogleIcon className="mr-2 h-4 w-4" />
          Continue with Google
        </Button>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          By continuing you agree to keep your bill data on this device's account.
        </p>
      </div>
    </div>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44A7.27 7.27 0 0 1 4.9 12a7.27 7.27 0 0 1 7.3-7.27c1.87 0 3.57.66 4.9 1.94l2.04-2.04A9.8 9.8 0 0 0 12.2 2 10.1 10.1 0 0 0 2.05 12 10.1 10.1 0 0 0 12.2 22c5.05 0 9.4-3.67 9.4-9.94 0-.66-.07-1.32-.25-1.96z"
      />
    </svg>
  );
}
