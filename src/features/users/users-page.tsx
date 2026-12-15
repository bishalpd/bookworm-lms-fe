"use client";
import { TablePagination } from "@/components/shared/table-pagination";
import { useTablePage } from "@/features/shared/use-search";
import { useSearch } from "@/features/shared/use-search";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { useEffect, useRef, useState } from "react";
import { Alert, App, Button, Form, Input } from "antd";
import {
  AddButton,
  DeleteConfirmation,
  DetailModal,
  ErrorState,
  FormModal,
  LoadingState,
  ManagementTable,
  PageHeader,
  RowActions,
  SearchInput,
} from "@/components/shared/ui";
import { setMockFault } from "@/mocks/users";
import { useQueryScope } from "@/providers/QueryProvider";
import { usersApi } from "@/services/users/users.api";
import { HttpError, getErrorMessage } from "@/lib/http/http-error";
import type { UserInput, UserView } from "./users.types";
import { useUsers } from "./hooks/useUsers";
import { useCreateUser } from "./hooks/useCreateUser";
import { useUpdateUser } from "./hooks/useUpdateUser";
import { useDeleteUser } from "./hooks/useDeleteUser";
import {
  createUserSchema,
  updateUserSchema,
  userFieldRule,
} from "./users.schemas";
export function UsersPage() {
  const scope = useQueryScope();
  const { search, setSearch, term } = useSearch();
  const tablePage = useTablePage(term);
  const [dialog, setDialog] = useState<
    "add" | "edit" | "view" | "delete" | null
  >(null);
  const [selected, setSelected] = useState<UserView | null>(null);
  const detailQuery = useQuery({
    queryKey: queryKeys.users.detail(scope, selected?.id ?? null),
    queryFn: ({ signal }) => usersApi.detail(selected!.id, signal),
    enabled: dialog === "view" && !!selected && scope.source === "live",
    meta: { accountId: scope.userId },
  });
  const detailRecord = scope.source === "live" ? detailQuery.data : selected;
  const detailLoading = scope.source === "live" && detailQuery.isPending;
  const [error, setError] = useState("");
  const [form] = Form.useForm<UserInput>();
  const { message } = App.useApp();
  const submitting = useRef(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setMockFault(
      params.get("fault") === "load"
        ? "load"
        : params.get("fault") === "mutation"
          ? "mutation"
          : null,
    );
    return () => setMockFault(null);
  }, []);
  const query = useUsers({
    search: term,
    page: tablePage.page,
    pageSize: tablePage.pageSize,
  });
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const pending =
    createUser.isPending || updateUser.isPending || deleteUser.isPending;
  const close = () => {
    if (submitting.current) return;
    setDialog(null);
    setError("");
    form.resetFields();
  };
  const mutationCallbacks = {
    onSuccess: () => {
      createUser.reset();
      updateUser.reset();
      deleteUser.reset();
      submitting.current = false;
      close();
      message.success("User changes saved");
    },
    onError: (error: Error) => {
      createUser.reset();
      updateUser.reset();
      deleteUser.reset();
      submitting.current = false;
      setError(getErrorMessage(error));
      if (error instanceof HttpError)
        form.setFields(
          error.fields.map((field) => ({
            name: field.field.replace(/^body\./, "") as keyof UserInput,
            errors: [field.message],
          })),
        );
    },
  };
  const open = (type: typeof dialog, user?: UserView) => {
    setSelected(user ?? null);
    setError("");
    form.resetFields();
    if (user && type === "edit")
      form.setFieldsValue({
        name: user.name,
        email: user.email,
        username: user.username,
      });
    setDialog(type);
  };
  const save = (values: UserInput) => {
    if (submitting.current) return;
    submitting.current = true;
    setError("");
    const parsed = (
      dialog === "edit" ? updateUserSchema : createUserSchema
    ).safeParse(values);
    if (!parsed.success) {
      submitting.current = false;
      setError(parsed.error.issues[0].message);
      return;
    }
    const input = parsed.data;
    if (!input.password) delete input.password;
    if (dialog === "edit" && selected)
      updateUser.mutate({ id: selected.id, values: input }, mutationCallbacks);
    else createUser.mutate(input, mutationCallbacks);
  };
  const rows = query.data ?? [];
  return (
    <>
      <PageHeader title="User Management">
        <AddButton onClick={() => open("add")}>Add User</AddButton>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by ID or Name"
        />
      </PageHeader>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          message={getErrorMessage(query.error)}
          retry={() => {
            setMockFault(null);
            void query.refetch();
          }}
        />
      ) : (
        <ManagementTable
          headers={["ID", "Name", "Email", "Username", "Action"]}
          empty={!rows.length}
        >
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.id}</td>
              <td>{row.name}</td>
              <td>{row.email}</td>
              <td>{row.username}</td>
              <td>
                <RowActions
                  name={row.name}
                  onEdit={() => open("edit", row)}
                  onDelete={() => open("delete", row)}
                  onView={() => open("view", row)}
                />
              </td>
            </tr>
          ))}
        </ManagementTable>
      )}
      {scope.source === "live" && query.pageInfo && (
        <TablePagination
          {...tablePage}
          total={query.pageInfo.total}
          busy={query.isFetching}
        />
      )}
      <FormModal
        open={dialog === "add" || dialog === "edit"}
        title={dialog === "edit" ? "Update User" : "Add User"}
        onClose={close}
        busy={pending}
      >
        <Form
          form={form}
          onFinish={save}
          layout="vertical"
          requiredMark={false}
          className="user-form"
          autoComplete="off"
        >
          <Form.Item
            name="name"
            label="Name"
            rules={[userFieldRule("name", dialog === "edit")]}
          >
            <Input placeholder="Name" />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[userFieldRule("email", dialog === "edit")]}
          >
            <Input placeholder="Email" />
          </Form.Item>
          <div className="paired-fields">
            <Form.Item
              name="username"
              label="Username"
              rules={[userFieldRule("username", dialog === "edit")]}
            >
              <Input placeholder="Username" autoComplete="off" />
            </Form.Item>
            <Form.Item
              name="password"
              label="Password"
              rules={[userFieldRule("password", dialog === "edit")]}
            >
              <Input.Password
                placeholder="Password"
                autoComplete="new-password"
                visibilityToggle={false}
              />
            </Form.Item>
          </div>
          {error && <Alert type="error" title={error} showIcon />}
          <div className="modal-footer">
            <Button onClick={close} disabled={pending}>
              CANCEL
            </Button>
            <Button type="primary" htmlType="submit" loading={pending}>
              {dialog === "edit" ? "UPDATE" : "ADD"}
            </Button>
          </div>
        </Form>
      </FormModal>
      <DetailModal open={dialog === "view"} onClose={close}>
        {detailQuery.isError ? (
          <ErrorState
            message={getErrorMessage(detailQuery.error)}
            retry={() => void detailQuery.refetch()}
          />
        ) : detailLoading ? (
          <LoadingState />
        ) : (
          detailRecord && (
            <div className="user-details">
              <dl>
                <div>
                  <dt>User ID</dt>
                  <dd>{detailRecord.id}</dd>
                </div>
                <div>
                  <dt>Name</dt>
                  <dd>{detailRecord.name}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{detailRecord.email}</dd>
                </div>
                <div>
                  <dt>Username</dt>
                  <dd>{detailRecord.username}</dd>
                </div>
              </dl>
              <div className="saved-by">
                <span>Saved by :</span>
                <p>
                  {detailRecord.savedBy?.name ?? "Not available"}
                  <br />
                  {detailRecord.savedBy && `(${detailRecord.savedBy.role})`}
                </p>
              </div>
            </div>
          )
        )}
      </DetailModal>
      <DeleteConfirmation
        open={dialog === "delete"}
        onClose={close}
        busy={pending}
        error={error}
        onConfirm={() => {
          if (selected && !submitting.current) {
            submitting.current = true;
            deleteUser.mutate(selected.id, mutationCallbacks);
          }
        }}
      />
    </>
  );
}
