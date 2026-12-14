export interface BookInput {
  name: string;
  author: string;
  language: string;
  type: string;
  quantity: number;
  description: string;
}
export interface Book extends BookInput {
  id: number;
  availability: "Available" | "Borrowed";
  savedBy: { name: string; role: string };
}
