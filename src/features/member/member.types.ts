export interface MemberBook {
  id: number;
  name: string;
  type: string;
  language: string;
  availability: "Available" | "Borrowed";
}
export interface MemberLoan {
  id: number;
  userId: number;
  books: MemberBook[];
  dueDate: string;
  createdAt: string;
  returnedAt?: string;
  status: "borrowed" | "returned";
}
export interface MemberLibrary {
  inventory: MemberBook[];
  loans: MemberLoan[];
}
export type MemberTab = "borrowed" | "returned";
