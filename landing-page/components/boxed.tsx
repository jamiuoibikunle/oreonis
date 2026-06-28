export const Boxed = () => {
  return (
    <div className="boxed">
      <div
        className="divider hidden xl:block"
        style={{ transform: "translateX(10vw)" }}
      />
      <div
        className="divider hidden xl:block"
        style={{ transform: "translateX(90vw)" }}
      />
      <div
        className="divider block xl:hidden"
        style={{ transform: "translateX(5vw)" }}
      />
      <div
        className="divider block xl:hidden"
        style={{ transform: "translateX(95vw)" }}
      />
    </div>
  );
};
