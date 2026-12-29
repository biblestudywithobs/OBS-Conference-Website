import { isAdmin, configured } from "@/lib/server";
import Login from "../Login";
import Scanner from "./Scanner";

export const dynamic = "force-dynamic";

export default async function ScanPage() {
  if (await isAdmin()) return <Scanner />;
  return <Login ready={configured()} />;
}
