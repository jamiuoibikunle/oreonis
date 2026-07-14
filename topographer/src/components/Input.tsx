import type { FormProviderType, InputFieldType } from "../types";

export const FormProvider = ({ onSubmit, children }: FormProviderType) => {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
    </form>
  );
};

export const Input = ({ label, ...props }: InputFieldType) => {
  return (
    <label className="flex flex-col gap-3">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
};
