import { Outlet } from "react-router-dom";

import { Link } from "react-router-dom";

export const Header = () => {
  return (
    <div className="text-white font-extralight p-5 flex items-center justify-around gap-32 sticky top-0 *:shrink-0 z-20 shadow">
      <p className="flex items-center gap-5">
        <img src="/logo-white.svg" width={28} height={28} />
        <span>Oreonis</span>
      </p>
      <section className="flex items-center gap-10">
        <Link to="/">Jobs</Link>
        <Link to="/">Pricing</Link>
        <Link to="/">Blog</Link>
        <Link to="/">Contact</Link>
        <Link to="/">For Recruiters</Link>
      </section>
      <section className="inline-flex items-center gap-5">
        <Link to="/auth/login" className="py-3 px-4">
          Sign In
        </Link>
        <Link
          to="/auth/signup"
          className="py-3 px-4 rounded-lg bg-brand-primary"
        >
          Get Started
        </Link>
      </section>
    </div>
  );
};

export const Auth = () => {
  return (
    <div
      className="min-h-screen flex flex-col bg-cover bg-no-repeat text-white"
      style={{ backgroundImage: "url(/auth/background.webp)" }}
    >
      <section>
        <Header />
      </section>
      <Outlet />
    </div>
  );
};
