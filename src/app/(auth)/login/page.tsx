import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Sign in</h1>
      <LoginForm />
      {process.env.ALLOW_SIGNUP === "true" && (
        <p className="mt-4 text-sm text-gray-600">
          New setting? <Link className="text-teal-800 underline" href="/signup">Create an account</Link>
        </p>
      )}
    </>
  );
}
