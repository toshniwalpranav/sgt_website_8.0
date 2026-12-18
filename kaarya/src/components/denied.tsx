import Link from "next/link";

export function Denied({ what }: { what: string }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
      <h1 className="text-lg font-semibold">You don&apos;t have access to {what}</h1>
      <p className="mt-1 text-sm text-gray-600">Ask a Manager, MD or Main Admin to give you this permission.</p>
      <Link href="/board" className="btn mt-4">Back to the board</Link>
    </div>
  );
}
