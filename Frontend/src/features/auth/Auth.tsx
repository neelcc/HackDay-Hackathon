import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { client, request, zone } from "../../lib/api";
import { Brand, Cat } from "../../components/Cat";
import { Notice } from "../../components/ui";
import type { User } from "../../lib/types";
import { LogOut, ShieldCheck, Clock3, IndianRupee, Eye, EyeOff } from "lucide-react";

const schema = z.object({
  name: z.string().trim().max(70).optional(),
  email: z.email(),
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});
type Credentials = z.infer<typeof schema>;
const callbackURL = window.location.origin + "/";
export function Auth() {
  const [signup, set] = useState(false),
    [visible, show] = useState(false),
    [sent, notify] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
    clearErrors,
  } = useForm<Credentials>({ resolver: zodResolver(schema) });
  const login = useMutation({
    mutationFn: async (data: Credentials | "google") => {
      if (data === "google") {
        const response = await request<{ url: string }>("auth/sign-in/social", "POST", {
          provider: "google",
          callbackURL,
          disableRedirect: true,
        });
        window.location.assign(response.url);
        return;
      }
      const { email, password, name } = data;
      if (signup && !name) throw Error("Enter your name.");
      await request(signup ? "auth/sign-up/email" : "auth/sign-in/email", "POST", {
        email,
        password,
        ...(signup ? { name } : {}),
        callbackURL,
      });
      if (signup) notify(true);
      await client.invalidateQueries({ queryKey: ["me"] });
    },
  });
  return (
    <main className="auth">
      <div className="authbox">
        <aside>
          <Brand />
          <Cat />
          <div>
            <h2>Every rupee has a story.</h2>
            <p>Track daily spending, plan your budget and take your money diary on the road.</p>
          </div>
        </aside>
        <div className="authform">
          <h1>{signup ? "Create your account" : "Welcome back!"}</h1>
          <p className="muted">
            {signup ? "Start your personal money diary." : "Sign in to your money diary."}
          </p>
          {sent && <p role="status">Check your inbox to verify your email.</p>}
          <form className="stack" onSubmit={handleSubmit((data) => login.mutate(data))}>
            {signup && (
              <label>
                Name
                <input autoComplete="name" required placeholder="Your name" {...register("name")} />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                required
                placeholder="you@example.com"
                autoComplete="email"
                {...register("email")}
              />
            </label>
            <label>
              Password
              <div className="password">
                <input
                  autoComplete={signup ? "new-password" : "current-password"}
                  type={visible ? "text" : "password"}
                  required
                  placeholder="At least 8 characters"
                  {...register("password")}
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <p role="alert" className="error">
              {errors.email?.message || errors.password?.message || errors.name?.message}
            </p>
            <Notice error={login.error} />
            <button className="primary" disabled={login.isPending}>
              {login.isPending ? "Please wait…" : signup ? "Create account" : "Sign in"}
            </button>
          </form>
          <div className="or">or</div>
          <button
            className="secondary w-full"
            onClick={() => login.mutate("google")}
            disabled={login.isPending}
          >
            <b className="google">G</b>Continue with Google
          </button>
          <p className="text-center muted">
            {signup ? "Already have an account?" : "New to Pocket Paws?"}{" "}
            <button
              className="link"
              disabled={login.isPending}
              onClick={() => {
                set(!signup);
                login.reset();
                clearErrors();
              }}
            >
              {signup ? "Sign in" : "Create account"}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
export function Profile({ user }: { user: User }) {
  const logout = useMutation({
    mutationFn: () => request("auth/sign-out", "POST", {}),
    onSuccess: () => {
      client.clear();
      window.location.replace("/");
    },
  });
  const resend = useMutation({
    mutationFn: () =>
      request("auth/send-verification-email", "POST", { email: user.email, callbackURL }),
  });
  const profile = useMutation({
    mutationFn: (name: string) => request("auth/update-user", "POST", { name }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["me"] }),
  });
  return (
    <div className="stack narrow">
      <h1>Profile & settings</h1>
      <section className="card stack">
        <h2>{user.email}</h2>
        <p className="inline">
          <ShieldCheck />
          {user.emailVerified ? "Email verified" : "Check your inbox to verify your email."}
        </p>
        {!user.emailVerified && (
          <button
            className="secondary"
            disabled={resend.isPending || resend.isSuccess}
            onClick={() => resend.mutate()}
          >
            {resend.isSuccess ? "Verification sent" : "Resend verification"}
          </button>
        )}
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name")).trim();
            if (name) profile.mutate(name);
          }}
        >
          <label>
            Display name
            <input required maxLength={70} name="name" defaultValue={user.name} />
          </label>
          <button className="primary" disabled={profile.isPending}>
            Save name
          </button>
          {profile.isSuccess && <p role="status">Name saved.</p>}
        </form>
      </section>
      <section className="card stack">
        <p className="inline">
          <Clock3 />
          {zone} · Device time
        </p>
        <p className="inline">
          <IndianRupee />
          Indian rupees (INR)
        </p>
      </section>
      <Notice error={logout.error || resend.error || profile.error} />
      <button className="secondary" disabled={logout.isPending} onClick={() => logout.mutate()}>
        <LogOut />
        Sign out
      </button>
    </div>
  );
}
