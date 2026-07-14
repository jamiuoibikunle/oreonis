import type { ReactNode } from "react";

interface Job {
  id: string;
  url: string;
  title: string;
  description: string;
  company: string;
  city: string;
  region: string;
  country: string;
  job_location_type: string;
  skills: string;
  qualifications: string;
  responsibilities: string;
  employment_type: string;
  date_posted: string;
  valid_through: string;
  salary_currency: string;
  salary_min: number;
  salary_max: number;
  salary_period: string;
  created_at: string;
  updated_at: string;
}

interface IUser {
  firstName: string;
  lastName: string;
  email: string;
}

interface FormProviderType {
  onSubmit: () => void;
  children: ReactNode;
}

type InputFieldType = React.ComponentPropsWithoutRef<"input"> & {
  label: string;
};

interface Role {
  id: string;
  title: string;
  company: string;
  responsibilities: string;
  started_at: string;
  ended_at: string;
  status: string;
}
