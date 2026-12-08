import { notFound } from "next/navigation";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  if (process.env.ALLOW_SIGNUP !== "true") notFound();
  return (
    <>
      <h1 className="mb-1 text-xl font-semibold">Create your setting account</h1>
      <p className="mb-4 text-sm text-gray-600">You will be the registered childminder (account owner).</p>
      <SignupForm />
    </>
  );
}
