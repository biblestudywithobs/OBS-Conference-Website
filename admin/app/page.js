import { isAdmin, configured } from "@/lib/server";
import Login from "./Login";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (await isAdmin()) return <Dashboard />;
  return <Login ready={configured()} />;
}
