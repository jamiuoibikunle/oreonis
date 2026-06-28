import { DividerProps } from "@/types/components";

export const Divider = ({ position = 50, ...props }: DividerProps) => {
  return (
    <div
      className="divider"
      style={{ transform: `translateX(${position}vw)` }}
      {...props}
    />
  );
};
