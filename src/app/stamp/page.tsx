import { preview } from "@/app/preview";
import { OpenStamp } from "@/components/voyage/OpenStamp";

export const metadata = preview("stamp", "An ocean for you · PATCHES",
  "A paper boat leaves the city at dawn. Follow it out to sea on a moving postage stamp.");

export default function Page() {
  return <OpenStamp />;
}
