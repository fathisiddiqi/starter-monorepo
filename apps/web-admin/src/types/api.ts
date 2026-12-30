export interface ApiResponse<T> {
  data: T;
  pagination?: {
    offset: number;
    limit: number;
    total?: number;
  };
}
