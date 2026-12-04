import { FlaskConical, LogIn } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "../../ui/Button";
import { Input } from "../../ui/Field";
import { AuthLayout } from "./AuthLayout";
import s from "./AuthLayout.module.css";
import { useAuth } from "./useAuth";

/** The member that `vp run seed` adds when it is given no email. */
const SEEDED_EMAIL = "you@example.com";

export function SignInPage() {
  const { signIn, signInForTesting, error } = useAuth();
  const [busy, setBusy] = useState(false);
  const [testEmail, setTestEmail] = useState(SEEDED_EMAIL);

  const onSignIn = async () => {
    setBusy(true);
    await signIn();
    setBusy(false);
  };

  const onTestSignIn = async (event: FormEvent) => {
    event.preventDefault();
    if (!signInForTesting || !testEmail.trim()) return;
    setBusy(true);
    await signInForTesting(testEmail.trim());
    setBusy(false);
  };

  return (
    <AuthLayout title="Food Planner">
      <p className={s.text}>Plan your meals together and turn them into a shopping list.</p>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      <Button variant="primary" block icon={<LogIn />} onClick={onSignIn} disabled={busy}>
        Sign in with Google
      </Button>
      {signInForTesting && (
        <form className={s.testSignIn} onSubmit={onTestSignIn}>
          <Input
            type="email"
            value={testEmail}
            onChange={(event) => setTestEmail(event.target.value)}
            aria-label="Test account email"
            autoCapitalize="off"
          />
          <Button type="submit" block icon={<FlaskConical />} disabled={busy || !testEmail.trim()}>
            Sign in as test account (emulator)
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
