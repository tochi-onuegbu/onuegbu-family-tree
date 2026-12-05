import { redirect } from "next/navigation";

// The old design's pages now live inside the lineage view.
export default function Retired() {
  redirect("/");
}
