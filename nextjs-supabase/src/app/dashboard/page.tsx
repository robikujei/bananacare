import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAssistance, createReport, deleteAssistance, deleteReport, updateAssistance, updateFarmProfile, updateReport } from "./actions";
import { signOut } from "@/app/auth/actions";

export const instant = false;
const reportStatuses = ["Reported", "Under Monitoring", "Resolved"];
const assistanceStatuses = ["Pending", "In Progress", "Completed"];
type FarmProfile = { full_name: string; contact_number: string; location: string; farm_size: number; banana_variety: string; estimated_production: number | null };
type Report = { id: number; problem_type: string; affected_area: number; description: string; status: string; remarks: string | null; farm_profiles?: { full_name: string } | null };
type Assistance = { id: number; assistance_type: string; recommendation: string | null; status: string; created_at: string; farm_profiles?: { full_name: string } | null };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  const { data: profile } = await supabase.from("profiles").select("id,role").eq("id", user.id).single();
  if (!profile) redirect("/auth?error=Your%20profile%20is%20not%20ready.");
  const admin = profile.role === "admin";
  const farmResult = !admin ? await supabase.from("farm_profiles").select("*").eq("user_id", profile.id).single() : { data: null };
  const reportsResult = admin
    ? await supabase.from("disease_reports").select("*,farm_profiles!disease_reports_farmer_id_fkey(full_name)").order("created_at", { ascending: false })
    : await supabase.from("disease_reports").select("*").eq("farmer_id", profile.id).order("created_at", { ascending: false });
  const assistanceResult = admin
    ? await supabase.from("assistance_requests").select("*,farm_profiles!assistance_requests_farmer_id_fkey(full_name)").order("created_at", { ascending: false })
    : await supabase.from("assistance_requests").select("*").eq("farmer_id", profile.id).order("created_at", { ascending: false });
  const farm = farmResult.data as FarmProfile | null;
  const reports = (reportsResult.data ?? []) as unknown as Report[];
  const requests = (assistanceResult.data ?? []) as unknown as Assistance[];

  return <main className="shell">
    <div className="page-head"><div><p className="eyebrow">{admin ? "Agriculture staff portal" : "Farmer dashboard"}</p><h1>{admin ? "Monitoring overview" : "Your farm activity"}</h1><p className="muted">{user.email}</p></div><form action={signOut}><button className="button secondary">Sign out</button></form></div>
    {params.notice && <p className="notice">{params.notice}</p>}{params.error && <p className="error">{params.error}</p>}
    <section className="stats"><article><small>Condition reports</small><strong>{reports.length}</strong></article><article><small>Open reports</small><strong>{reports.filter((x) => x.status !== "Resolved").length}</strong></article><article><small>Assistance requests</small><strong>{requests.length}</strong></article><article><small>Pending support</small><strong>{requests.filter((x) => x.status !== "Completed").length}</strong></article></section>
    {!admin && farm && <><section className="section-head"><div><h2>Farm profile</h2><p className="muted">Keep your farm information accurate for staff follow-up.</p></div></section><section className="card"><form action={updateFarmProfile}><div className="form-grid"><label>Full name<input name="full_name" defaultValue={farm.full_name} required /></label><label>Contact number<input name="contact_number" defaultValue={farm.contact_number} required /></label><label>Farm location<input name="location" defaultValue={farm.location} required /></label><label>Farm size (ha)<input name="farm_size" type="number" min="0.01" step="0.01" defaultValue={farm.farm_size} required /></label><label>Banana variety<input name="banana_variety" defaultValue={farm.banana_variety} required /></label><label>Estimated production<input name="estimated_production" type="number" min="0" step="0.01" defaultValue={farm.estimated_production ?? ""} /></label></div><button className="button primary">Save farm profile</button></form></section><div className="grid"><section className="card"><h2>New condition report</h2><form action={createReport}><label>Problem type<select name="problem_type"><option>Sigatoka</option><option>Pest infestation</option><option>Soil concern</option><option>Weather damage</option><option>Other</option></select></label><label>Affected area (ha)<input name="affected_area" type="number" min="0.01" step="0.01" required /></label><label>Description<textarea name="description" required rows={3} /></label><button className="button primary">Submit report</button></form></section><section className="card"><h2>Request assistance</h2><form action={createAssistance}><label>Assistance type<select name="assistance_type"><option>Farm Visit</option><option>Technical Advice</option><option>Planting Materials</option><option>Disease Control</option></select></label><label>Request details<textarea name="recommendation" rows={3} /></label><button className="button primary">Request assistance</button></form></section></div></>}
    <Records reports={reports} requests={requests} admin={admin} />
  </main>;
}

function Records({ reports, requests, admin }: { reports: Report[]; requests: Assistance[]; admin: boolean }) {
  return <><section className="section-head"><div><h2>Condition monitoring</h2><p className="muted">{admin ? "Review, update, or remove reports." : "Your submitted reports."}</p></div></section><div className="grid">{reports.map((r) => <article className="card compact" key={r.id}><div className="card-title"><div><strong>{r.problem_type}</strong><small>{admin ? r.farm_profiles?.full_name : "Your report"} · {r.affected_area} ha</small></div><span className="badge">{r.status}</span></div><p>{r.description}</p>{admin && <form action={updateReport}><input name="id" type="hidden" value={r.id} /><label>Status<select name="status" defaultValue={r.status}>{reportStatuses.map((x) => <option key={x}>{x}</option>)}</select></label><label>Staff remarks<textarea name="remarks" defaultValue={r.remarks ?? ""} rows={2} /></label><button className="button primary">Update</button></form>}<form action={deleteReport}><input name="id" type="hidden" value={r.id} /><button className="button secondary">Delete</button></form></article>)}{reports.length === 0 && <p className="empty">No reports submitted.</p>}</div><section className="section-head"><div><h2>Assistance tracking</h2><p className="muted">{admin ? "Record support progress and recommendations." : "Your assistance requests."}</p></div></section><div className="grid">{requests.map((r) => <article className="card compact" key={r.id}><div className="card-title"><div><strong>{r.assistance_type}</strong><small>{admin ? r.farm_profiles?.full_name : "Your request"} · {r.created_at.slice(0, 10)}</small></div><span className="badge">{r.status}</span></div>{admin ? <form action={updateAssistance}><input name="id" type="hidden" value={r.id} /><label>Status<select name="status" defaultValue={r.status}>{assistanceStatuses.map((x) => <option key={x}>{x}</option>)}</select></label><label>Recommendation<textarea name="recommendation" defaultValue={r.recommendation ?? ""} rows={3} /></label><button className="button primary">Update</button></form> : <p>{r.recommendation || "No recommendation yet."}</p>}<form action={deleteAssistance}><input name="id" type="hidden" value={r.id} /><button className="button secondary">Delete</button></form></article>)}{requests.length === 0 && <p className="empty">No assistance requests.</p>}</div></>;
}
