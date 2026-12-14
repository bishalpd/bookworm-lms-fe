"use client";
import { z } from "zod";
import { ManagementScreen } from "@/features/shared/management-screen";
import { useBranches } from "./hooks/useBranches";
const required = (label: string) =>
  z
    .string({ error: `Enter ${label.toLowerCase()}` })
    .trim()
    .min(1, `Enter ${label.toLowerCase()}`)
    .max(200);
export const branchSchema = z.object({
  name: required("Name"),
  contactNo: required("Contact number").regex(
    /^[+\d][\d ()-]{5,24}$/,
    "Enter a valid contact number",
  ),
  location: required("Location"),
});
export function BranchesPage() {
  const { query, mutation } = useBranches();
  return (
    <ManagementScreen
      noun="Branch"
      query={query}
      mutation={mutation}
      schema={branchSchema}
      searchFields={["name"]}
      columns={[
        { key: "name", label: "Name" },
        { key: "contactNo", label: "Contact No" },
        { key: "location", label: "Location" },
      ]}
      fields={[
        { name: "name", label: "Name" },
        { name: "contactNo", label: "Contact No" },
        { name: "location", label: "Location" },
      ]}
    />
  );
}
