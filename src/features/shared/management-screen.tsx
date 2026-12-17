"use client";
import {
  TablePagination,
  type TablePaginationProps,
} from "@/components/shared/table-pagination";
import { useSearch } from "@/features/shared/use-search";
import { useQuery } from "@tanstack/react-query";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import "./library.css";
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { Alert, App, Button, Form, Input, InputNumber } from "antd";
import { z } from "zod";
import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query";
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
import { HttpError, getErrorMessage } from "@/lib/http/http-error";
export interface ManagementField {
  name: string;
  label: string;
  kind?: "number" | "textarea";
  paired?: boolean;
  control?: ReactElement;
  detailKey?: string;
}
type RecordView = { id: number; savedBy?: { name: string; role: string } };
export function ManagementScreen<
  T extends RecordView & Input,
  Input extends { name: string },
>({
  noun,
  fields,
  columns,
  schema,
  query,
  mutation,
  searchFields,
  rounded = false,
  onSearch,
  loadDetail,
  pagination,
  formNote,
}: {
  noun: "Book" | "Branch";
  fields: ManagementField[];
  columns: { key: keyof T; label: string }[];
  schema: z.ZodType<Input>;
  query: Pick<
    UseQueryResult<T[], Error>,
    "data" | "isPending" | "isError" | "error"
  > & { refetch: () => unknown };
  mutation: UseMutationResult<
    T[],
    Error,
    { kind: "save"; input: Input; id?: number } | { kind: "delete"; id: number }
  >;
  searchFields: (keyof T)[];
  rounded?: boolean;
  onSearch?: (search: string) => void;
  pagination?: TablePaginationProps;
  formNote?: ReactNode;
  loadDetail?: (id: number, signal?: AbortSignal) => Promise<T>;
}) {
  const { search, setSearch, term } = useSearch();
  useEffect(() => {
    onSearch?.(term);
  }, [term, onSearch]);
  const [dialog, setDialog] = useState<
    "add" | "edit" | "view" | "delete" | null
  >(null);
  const [selected, setSelected] = useState<T | null>(null);
  const scope = useQueryScope();
  const detailQuery = useQuery({
    queryKey: queryKeys[noun === "Branch" ? "branches" : "books"].detail(
      scope,
      selected?.id ?? null,
    ),
    queryFn: ({ signal }) => loadDetail!(selected!.id, signal),
    enabled: dialog === "view" && !!selected && !!loadDetail,
    meta: { accountId: scope.userId },
  });
  const detailRecord = loadDetail ? detailQuery.data : selected;
  const detailLoading = !!loadDetail && detailQuery.isPending;
  const [error, setError] = useState("");
  const [form] = Form.useForm();
  const busy = useRef(false);
  const { message } = App.useApp();
  const close = () => {
    if (busy.current) return;
    setDialog(null);
    setError("");
  };
  const open = (kind: typeof dialog, row?: T) => {
    setSelected(row ?? null);
    setError("");
    form.resetFields();
    if (kind === "edit" && row) form.setFieldsValue(row);
    setDialog(kind);
  };
  const submit = (operation: Parameters<typeof mutation.mutate>[0]) => {
    if (busy.current) return;
    busy.current = true;
    setError("");
    mutation.mutate(operation, {
      onSuccess: () => {
        busy.current = false;
        close();
        void message.success(`${noun} changes saved`);
        mutation.reset();
      },
      onError: (error) => {
        busy.current = false;
        setError(getErrorMessage(error));
        if (error instanceof HttpError)
          form.setFields(
            error.fields.map((field) => ({
              name: field.field
                .replace(/^body\./, "")
                .replace(/^contact_no$/, "contactNo")
                .replace(/^author_id$/, "authorId")
                .replace(/^category_id$/, "categoryId"),
              errors: [field.message],
            })),
          );
        mutation.reset();
      },
    });
  };
  const rows = onSearch
    ? (query.data ?? [])
    : (query.data ?? []).filter((row) =>
        [row.id, ...searchFields.map((key) => row[key])].some((value) =>
          String(value).toLowerCase().includes(term.trim().toLowerCase()),
        ),
      );
  const renderField = (field: ManagementField) => (
    <Form.Item
      key={field.name}
      name={field.name}
      label={field.label}
      rules={[
        {
          validator: async (_, value) => {
            const values = { ...form.getFieldsValue(), [field.name]: value };
            const parsed = schema.safeParse(values);
            if (!parsed.success) {
              const issue = parsed.error.issues.find(
                (issue) => issue.path[0] === field.name,
              );
              if (issue) throw new Error(issue.message);
            }
          },
        },
      ]}
    >
      {field.control ??
        (field.kind === "number" ? (
          <InputNumber
            min={1}
            precision={0}
            placeholder={field.label}
            style={{ width: "100%" }}
          />
        ) : field.kind === "textarea" ? (
          <Input.TextArea rows={3} placeholder={field.label} />
        ) : (
          <Input placeholder={field.label} />
        ))}
    </Form.Item>
  );
  const paired = fields.filter((field) => field.paired);
  return (
    <section className={rounded ? "book-management" : "branch-management"}>
      <PageHeader title={`${noun} Management`}>
        <AddButton onClick={() => open("add")}>{`Add ${noun}`}</AddButton>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={`Search by ID or ${noun === "Book" ? "Type" : "Name"}`}
        />
      </PageHeader>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          message={getErrorMessage(query.error)}
          retry={() => void query.refetch()}
        />
      ) : (
        <ManagementTable
          headers={["ID", ...columns.map((col) => col.label), "Action"]}
          empty={!rows.length}
          emptyMessage={`No ${noun.toLowerCase()}s found.`}
        >
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.id}</td>
              {columns.map((col) => (
                <td key={String(col.key)}>{String(row[col.key])}</td>
              ))}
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
      {pagination && <TablePagination {...pagination} />}
      <FormModal
        forceRender
        width={noun === "Book" ? 280 : 470}
        className={noun === "Book" ? "compact-book-modal" : ""}
        book={noun === "Book"}
        open={dialog === "add" || dialog === "edit"}
        title={`${dialog === "edit" ? "Update" : "Add"} ${noun}`}
        onClose={close}
        busy={mutation.isPending}
      >
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          className={`user-form ${noun.toLowerCase()}-form`}
          onFinish={(values) => {
            const parsed = schema.safeParse(values);
            if (!parsed.success) {
              setError(parsed.error.issues[0].message);
              return;
            }
            submit({
              kind: "save",
              input: parsed.data,
              id: dialog === "edit" ? selected?.id : undefined,
            });
          }}
        >
          {fields
            .filter((field) => !field.paired && field.kind !== "textarea")
            .map(renderField)}
          {paired.length > 0 && (
            <div className="paired-fields">{paired.map(renderField)}</div>
          )}
          {fields.filter((field) => field.kind === "textarea").map(renderField)}
          {formNote}
          {error && <Alert type="error" title={error} />}
          <div className="modal-footer">
            <Button disabled={mutation.isPending} onClick={close}>
              CANCEL
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={mutation.isPending}
            >
              {dialog === "edit" ? "UPDATE" : "ADD"}
            </Button>
          </div>
        </Form>
      </FormModal>
      <DetailModal
        width={noun === "Book" ? 340 : 470}
        className={noun === "Book" ? "book-view-modal" : ""}
        book={noun === "Book"}
        open={dialog === "view"}
        title={`View ${noun}`}
        onClose={close}
      >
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
                  <dt>{noun} ID</dt>
                  <dd>{detailRecord.id}</dd>
                </div>
                {fields
                  .filter((field) => field.name !== "quantity")
                  .map((field) => (
                    <div key={field.name}>
                      <dt>{field.label}</dt>
                      <dd>
                        {String(
                          detailRecord[
                            (field.detailKey ?? field.name) as keyof T
                          ],
                        )}
                      </dd>
                    </div>
                  ))}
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
        busy={mutation.isPending}
        error={error}
        onConfirm={() => {
          if (selected) submit({ kind: "delete", id: selected.id });
        }}
      />
    </section>
  );
}
