export interface BranchInput {
  name: string;
  contactNo: string;
  location: string;
}
export interface Branch extends BranchInput {
  id: number;
  savedBy?: { name: string; role: string };
}
