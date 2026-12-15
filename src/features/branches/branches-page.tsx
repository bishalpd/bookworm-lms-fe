"use client";
import { ManagementScreen } from "@/features/shared/management-screen";
import { useBranches } from "./hooks/useBranches";
import { useTablePage } from "@/features/shared/use-search";
import { useState } from "react";
import { branchInputSchema } from "@/services/management/contracts";
import { branchesApi } from "@/services/branches/branches.api";
import { useQueryScope } from "@/providers/QueryProvider";
export const branchSchema = branchInputSchema;
export function BranchesPage() {
  const [search, setSearch] = useState("");
  const scope = useQueryScope();
  const tablePage = useTablePage(search);
  const { query, mutation, pageInfo } = useBranches(
    search,
    tablePage.page,
    tablePage.pageSize,
  );
  return (
    <ManagementScreen
      noun="Branch"
      pagination={
        scope.source === "live" && pageInfo
          ? { ...tablePage, total: pageInfo.total, busy: query.isFetching }
          : undefined
      }
      onSearch={scope.source === "live" ? setSearch : undefined}
      loadDetail={scope.source === "live" ? branchesApi.detail : undefined}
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
