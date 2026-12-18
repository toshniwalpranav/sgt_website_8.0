import Link from "next/link";

export function NoProject({ canAdmin }: { canAdmin: boolean }) {
  return (
    <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
      <h1 className="text-lg font-semibold">No project yet</h1>
      <p className="mt-1 text-sm text-gray-600">{canAdmin ? "Create the first project in the Admin portal, then add stories to it." : "Ask your admin to create a project."}</p>
      {canAdmin && <Link href="/admin#projects" className="btn-primary mt-4">Open Admin portal</Link>}
    </div>
  );
}
