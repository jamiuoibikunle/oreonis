export const Divider = ({ position = 50 }: DividerProps) => {
  return (
    <div
      className="divider"
      style={{ transform: `translateX(${position}vw)` }}
    />
  );
};
