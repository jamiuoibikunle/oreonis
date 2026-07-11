import { Outlet } from "react-router-dom";
import { Header } from "../components/Header";

export const Auth = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <section>
        <Header />
      </section>
      <Outlet />
    </div>
  );
};
