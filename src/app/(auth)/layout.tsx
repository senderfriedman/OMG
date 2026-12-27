import { Logo } from "@/components/Logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-6 text-center">
        <Logo large />
        <p className="mt-2 font-bold text-gray-500">Your childminding day, made simple</p>
      </div>
      <div className="card">{children}</div>
    </main>
  );
}
