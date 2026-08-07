import { Header } from "@/components/Header";
import { Outlet } from "react-router-dom";

export const Auth = () => {
  return (
    <div
      className="min-h-screen flex flex-col bg-cover bg-no-repeat text-white"
      style={{ backgroundImage: "url(/auth/background.webp)" }}
    >
      <section>
        <Header theme="auth" />
      </section>
      <Outlet />
    </div>
  );
};
