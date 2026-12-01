import AppShell from "@/components/AppShell";
import { requirePage } from "@/lib/pageGuard";
import DutyManagerTeamView from "./view";

/**
 * F12: „Team heute“ als eigener Punkt des Duty Managers — Supervisor-Karten (Etagen, letzte Prüfung, Freigaben, Planverzug)
 * und das Tagesteam mit laufenden Pausen. Ausgelagert, damit die Startseite (Braucht Aufmerksamkeit, Kacheln, Etagen) kurz bleibt.
 */
export default async function DutyManagerTeamPage() {
  const session = await requirePage(["duty_manager"]);
  return (
    <AppShell title="nav.team" userName={session.name} role={session.role} backHref="/duty-manager" legacy={false}>
      <DutyManagerTeamView />
    </AppShell>
  );
}
