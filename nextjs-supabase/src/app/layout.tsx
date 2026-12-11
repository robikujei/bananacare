import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

export const instant = false;

export const metadata: Metadata = { title: "BananaCare", description: "Banana farm monitoring and farmer assistance system" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <html lang="en"><body><header className="topbar"><Link className="brand" href="/"><span>🍌</span> BananaCare</Link><nav>{user ? <><Link href="/dashboard">Dashboard</Link><form action={signOut}><button className="nav-button">Sign out</button></form></> : <><Link href="/auth?mode=register">Farmer</Link><Link href="/auth">Admin</Link></>}</nav></header>{children}<footer>BananaCare · Farm Monitoring and Assistance System · Classroom Demo</footer></body></html>;
}
