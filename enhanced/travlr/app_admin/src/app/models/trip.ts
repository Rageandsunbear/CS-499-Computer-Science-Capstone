export interface Trip {
  _id?: string; // MongoDB primary key; only present on trips returned by the API
  code: string;
  name: string;
  length: string;
  start: Date | string;
  resort: string;
  perPerson: string;
  image: string;
  description: string;
}
