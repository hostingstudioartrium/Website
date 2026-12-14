import { useState, type FormEvent } from "react";
import { signIn } from "@/services/admin-api";

/** The admin sign-in screen. Colours match the website: cream background, ink text, terracotta button. */
export function LoginPage({ onSignedIn }: { onSignedIn: () => void }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(username, password);
      onSignedIn();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[#f7f1ec] px-6 text-[#1d1b1a]">
      <form onSubmit={submit} className="w-full max-w-sm rounded-xl bg-[#f9f4f0] p-8 shadow-[0_8px_30px_rgba(29,27,26,0.12)]">
        <p className="font-serif text-3xl tracking-[0.2em]">ARTRIUM</p>
        <p className="mt-1 text-sm tracking-[0.15em] text-[#6b625c]">ADMIN SIGN IN</p>

        <label className="mt-8 block text-sm text-[#6b625c]" htmlFor="admin-user">
          User name
        </label>
        <input
          id="admin-user"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="mt-1 w-full rounded-md border border-[#ba9e7e] bg-white px-3 py-2 outline-none focus:border-[#b65f47]"
          required
        />

        <label className="mt-4 block text-sm text-[#6b625c]" htmlFor="admin-password">
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mt-1 w-full rounded-md border border-[#ba9e7e] bg-white px-3 py-2 outline-none focus:border-[#b65f47]"
          required
        />

        {error && <p className="mt-4 text-sm text-[#a84b31]" role="alert">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="mt-6 w-full rounded-md bg-[#b65f47] px-4 py-2.5 text-white transition-colors hover:bg-[#a84b31] disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
