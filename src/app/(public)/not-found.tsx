import { StatusScreen } from "@/components/status-screen";
import { missingPageMetadata } from "@/lib/site";

export const metadata = missingPageMetadata;

export default function NotFound() { return <StatusScreen notFound />; }
