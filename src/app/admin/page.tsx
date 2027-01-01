import { cookies } from "next/headers";
import { Pintu } from "@/components/admin/pintu";
import { adminConfigured, requireAdmin } from "@/lib/server/admin-session";
import { bacaIsiHalaman } from "@/lib/server/isi";

/* Sesi dibaca di server, jadi pemilik yang masih masuk langsung melihat panelnya. */
export default async function Admin() {
  const cookie = (await cookies()).toString();
  const { nama, esign } = (await bacaIsiHalaman()).profil;
  return <Pintu masuk={requireAdmin(new Request("http://admin", { headers: { cookie } })).ok} siap={adminConfigured()} nama={nama} esign={esign} />;
}
