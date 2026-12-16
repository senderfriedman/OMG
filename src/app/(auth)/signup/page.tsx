import { notFound } from "next/navigation";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  if (!process.env.SIGNUP_CODE) notFound();
  return (
    <>
      <h1 className="mb-1 text-xl font-extrabold">Create your setting account</h1>
      <p className="mb-4 text-sm text-gray-600">You will be the registered childminder (account owner).</p>
      <SignupForm />
    </>
  );
}
