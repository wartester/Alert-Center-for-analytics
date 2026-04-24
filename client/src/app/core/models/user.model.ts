export interface User {
  _id: string;
  EID: string;
  role: string;
  departmentId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  gender: string;
  img?: string;
}

export interface SearchUser {
  eid: string;
  name: string;
  imageUrl: string;
}

export interface LoginResponse {
  message: string;
  user: User;
}

export interface UserResponse {
  docs: User[];
  hasNextPage: boolean;
  hasPrevPage: boolean;
  limit: number | null;
  nextPage: number | null;
  page: number | null;
  pagingCounter: number | null;
  prevPage: number | null;
  totalDocs: number | null;
  totalPages: number | null;
}
