import { useSelector } from "react-redux";
import { Header } from "../../components/Header";
import type { RootState } from "../../store";
import { Link, Outlet } from "react-router-dom";
import { BsFillPersonFill } from "react-icons/bs";
import { RiSettings4Fill } from "react-icons/ri";
import { FaBriefcase } from "react-icons/fa6";

export const Profile = () => {
  const store = useSelector((state: RootState) => state.user);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />
      <div className="flex-1 flex flex-row">
        <section className="flex flex-col border-r border-brand-primary/15 w-full max-w-60">
          <div className="inline-flex items-center gap-4 p-4">
            <div className="size-8 bg-brand-primary/15 rounded-full flex items-center justify-center">
              <BsFillPersonFill size={20} />
            </div>
            <aside>
              <p>
                {store.user.firstName} {store.user.lastName}
              </p>
            </aside>
          </div>
          <hr className="text-brand-primary/15" />
          <div className="flex flex-col gap-5 p-4">
            <p>MENU</p>
            <Link to="/profile" className="inline-flex gap-4 items-center">
              <BsFillPersonFill size={16} />
              <span>Account</span>
            </Link>
            <Link
              to="/profile/roles"
              className="inline-flex gap-4 items-center"
            >
              <FaBriefcase size={16} />
              <span>Roles & Interests</span>
            </Link>
            <Link
              to="/profile/settings"
              className="inline-flex gap-4 items-center"
            >
              <RiSettings4Fill size={16} />
              <span>Settings</span>
            </Link>
          </div>
        </section>
        <section className="flex-1 p-5">
          <Outlet />
        </section>
      </div>
    </div>
  );
};
