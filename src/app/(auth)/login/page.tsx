import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-extrabold">Sign in</h1>
      <LoginForm />
      {process.env.SIGNUP_CODE && (
        <p className="mt-4 text-sm text-gray-600">
          New setting? <Link className="text-violet-800 underline" href="/signup">Create an account</Link>
        </p>
      )}
    </>
  );
}
