import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-extrabold">Sign in</h1>
      <LoginForm />
      <p className="mt-4 text-sm text-gray-600">New to OMG? Accounts are by invitation. Please ask OMG for your invitation link.</p>
    </>
  );
}
