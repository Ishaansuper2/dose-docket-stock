import { AlertCircle, CheckCircle2, Eye, EyeOff, Pill, Play } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";

type Mode = "signin" | "signup";

/** Full-screen mobile-friendly Sign In / Sign Up screen with Demo Mode option. */
export function AuthScreen() {
  const { isSupabaseConfigured, enterDemoMode, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isSupabaseConfigured) {
      setError("Supabase isn't configured yet. Add your keys to .env.local or tap Continue in Demo Mode.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (mode === "signup" && !displayName.trim()) {
      setError("Please enter your name so your family can recognize you.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        const result = await signIn(cleanEmail, password);
        if (result.error) setError(result.error);
      } else {
        const result = await signUp(cleanEmail, password, displayName);
        if (result.error) {
          setError(result.error);
        } else if (result.needsEmailConfirmation) {
          setSuccess(
            "Account created! Check your email inbox to confirm your address, then come back and sign in.",
          );
          setMode("signin");
          setPassword("");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-backdrop">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-center bg-background px-5 py-8 shadow-shell">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent text-primary">
            <Pill className="size-7" aria-hidden />
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground">MedMan</h1>
          <p className="mt-1 text-base text-muted-foreground">Family medicine reminders & stock</p>
        </div>

        {!isSupabaseConfigured && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3.5 text-sm text-foreground"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            <p className="leading-snug">
              <strong className="font-bold">Supabase isn't configured yet.</strong> Add your URL and publishable key to{" "}
              <code className="rounded bg-background/80 px-1 py-0.5 text-xs font-bold">.env.local</code> and restart
              the dev server to sign in. Demo Mode works right now!
            </p>
          </div>
        )}

        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div
            role="tablist"
            aria-label="Account mode"
            className="mb-5 grid grid-cols-2 rounded-lg bg-muted p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              onClick={() => switchMode("signin")}
              className={`h-10 rounded-md text-sm font-bold transition-colors ${
                mode === "signin"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              className={`h-10 rounded-md text-sm font-bold transition-colors ${
                mode === "signup"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "signup" && (
              <div className="space-y-1.5">
                <Label htmlFor="auth-display-name" className="text-sm font-bold">
                  Your Name
                </Label>
                <Input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Priya Sharma"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="h-12 text-base"
                  disabled={submitting}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="auth-email" className="text-sm font-bold">
                Email
              </Label>
              <Input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 text-base"
                disabled={submitting}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="auth-password" className="text-sm font-bold">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  placeholder={mode === "signup" ? "At least 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pr-11 text-base"
                  disabled={submitting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-foreground"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                <span>{success}</span>
              </div>
            )}

            <Button
              type="submit"
              className="h-12 w-full text-base font-bold"
              disabled={submitting || !isSupabaseConfigured}
            >
              {submitting
                ? mode === "signin"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "signin"
                  ? "Sign In"
                  : "Create Account"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-bold tracking-wider text-muted-foreground uppercase">
            <span className="h-px flex-1 bg-border" />
            <span>or</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={enterDemoMode}
            className="h-12 w-full gap-2 border-primary/40 bg-accent/50 text-base font-bold text-accent-foreground hover:bg-accent"
          >
            <Play className="size-4" aria-hidden />
            Continue in Demo Mode
          </Button>
          <p className="mt-2.5 text-center text-xs text-muted-foreground">
            Explore with sample medicines saved only on this device — no sign-in needed.
          </p>
        </div>
      </div>
    </div>
  );
}
