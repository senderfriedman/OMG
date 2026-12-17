import Link from "next/link";
import { findValidInvite } from "@/lib/invites";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const token = (await searchParams).invite;
  const invite = token ? await findValidInvite(token) : null;

  if (invite && token) {
    return (
      <>
        <h1 className="mb-1 text-xl font-extrabold">Welcome to OMG</h1>
        <p className="mb-4 text-sm text-gray-600">Set up your setting&apos;s account. You will be the registered childminder (account owner).</p>
        <SignupForm invite={token} inviteEmail={invite.email} />
      </>
    );
  }

  if (!token && process.env.SIGNUP_CODE) {
    return (
      <>
        <h1 className="mb-1 text-xl font-extrabold">Create an account</h1>
        <p className="mb-4 text-sm text-gray-600">Enter the sign-up code from OMG.</p>
        <SignupForm />
      </>
    );
  }

  return (
    <>
      <h1 className="mb-2 text-xl font-extrabold">{token ? "This invitation can't be used" : "By invitation only"}</h1>
      <p className="text-gray-700">
        {token
          ? "The link has expired, has already been used or was cancelled. Please ask OMG for a new invitation."
          : "OMG accounts are for OMG clients. If you are a client, please ask OMG for an invitation link."}
      </p>
      <p className="mt-4 text-sm"><Link className="text-violet-800 underline" href="/login">Already have an account? Sign in</Link></p>
    </>
  );
}
