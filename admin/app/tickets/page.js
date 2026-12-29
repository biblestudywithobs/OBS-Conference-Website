import { isAdmin, configured } from "@/lib/server";
import Login from "../Login";
import Tickets from "./Tickets";

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
  if (await isAdmin()) return <Tickets />;
  return <Login ready={configured()} />;
}
