"use client";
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
import { getErrorMessage } from "@/lib/http/http-error";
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
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [dialog, setDialog] = useState<
    "add" | "edit" | "view" | "delete" | null
  >(null);
  const [selected, setSelected] = useState<UserView | null>(null);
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
  const query = useUsers({ search: filter });
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();
  const pending =
    createUser.isPending || updateUser.isPending || deleteUser.isPending;
  useEffect(() => {
    const timer = setTimeout(() => setFilter(search.trim().toLowerCase()), 200);
    return () => clearTimeout(timer);
  }, [search]);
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
        {selected && (
          <div className="user-details">
            <dl>
              <div>
                <dt>User ID</dt>
                <dd>{selected.id}</dd>
              </div>
              <div>
                <dt>Name</dt>
                <dd>{selected.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{selected.email}</dd>
              </div>
              <div>
                <dt>Username</dt>
                <dd>{selected.username}</dd>
              </div>
            </dl>
            <div className="saved-by">
              <span>Saved by :</span>
              <p>
                {selected.savedBy?.name ?? "Not available"}
                <br />
                {selected.savedBy && `(${selected.savedBy.role})`}
              </p>
            </div>
          </div>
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
