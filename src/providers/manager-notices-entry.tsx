import { NoticesScreen } from "@/features/manager-notices";
import { ManagerHeader } from "./manager-header";
export function ManagerNoticesEntry() {
  return <NoticesScreen header={<ManagerHeader title="Avisos" />} />;
}
