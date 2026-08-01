import { useEffect, useRef, useState } from "react";
import { CiSearch } from "react-icons/ci";
import { useDispatch, useSelector } from "react-redux";
import { handleSearchInput } from "../store/search";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { BsChevronDown, BsFillPersonFill } from "react-icons/bs";
import type { RootState } from "../store";
import "@/styles/hamburger.min.css";

export const Header = () => {
  const dispatch = useDispatch();
  const timeout = useRef(0);

  const store = useSelector((state: RootState) => state.user);
  const [searchParams] = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const hamburger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      hamburger.current?.classList.add("is-active");
      window.document.body.style.overflow = "hidden";
    } else {
      hamburger.current?.classList.remove("is-active");
      window.document.body.style.overflow = "unset";
    }
  }, [isOpen]);

  const triggerComingShortly = () =>
    toast("Feature coming soon", { position: "bottom-left" });

  return (
    <div className="block">
      <div
        className="fixed flex xl:hidden flex-col items-center justify-center gap-5 h-dvh w-dvw bg-purple-50 inset-0 z-10 transition-all duration-500 p-10 py-52"
        style={{ transform: isOpen ? "translateX(0%)" : `translateX(100%)` }}
      >
        <Link to="/">Home</Link>
        <Link to="/pricing">Pricing</Link>
        <Link to="/blog">Blog</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/recruiters">For Recruiters</Link>
        <span className="flex-1"></span>
        <Link to="/auth/login">Sign In</Link>
        <Link to="/auth/signup" className="solid">
          Get Started
        </Link>
      </div>

      <div className="flex flex-col xl:flex-row items-center justify-between gap-x-32 gap-y-5  text-gray-900 px-5 py-2 sticky top-0 *:shrink-0 border-b border-blue-50 z-20">
        <section className="flex items-center justify-between w-full xl:w-fit">
          <p className="flex items-center gap-5 text-brand-primary">
            <img src="/logo.svg" />
            <span>Oreonis</span>
          </p>
          <button
            ref={hamburger}
            className="hamburger hamburger--collapse block xl:hidden"
            type="button"
            onClick={() => setIsOpen(!isOpen)}
          >
            <span className="hamburger-box">
              <span className="hamburger-inner"></span>
            </span>
          </button>
        </section>
        <section className="hidden xl:flex items-center gap-10">
          <Link to="/">Jobs</Link>
          <button onClick={triggerComingShortly}>Scholarships</button>
          <button onClick={triggerComingShortly}>Saved</button>
        </section>
        <section className="inline-flex flex-1 gap-5 bg-brand-primary/5 rounded-md xl:rounded-full p-5 xl:py-3">
          <CiSearch size={25} />
          <input
            type="text"
            name="search"
            id="search"
            placeholder="Search for job posts, scholarships, etc"
            className="w-full focus:border-none focus:outline-none"
            defaultValue={searchParams.get("search") || ""}
            onChange={(e) => {
              clearTimeout(timeout.current);

              timeout.current = setTimeout(
                () => dispatch(handleSearchInput(e.target.value)),
                1000,
              ) as unknown as number;
            }}
          />
        </section>
        <section className="inline-flex items-center gap-5">
          <Link
            hidden={store.token != ""}
            to="/auth/login"
            className="hidden xl:block"
          >
            Login
          </Link>
          <Link
            hidden={store.token != ""}
            to="/auth/signup"
            className="hidden xl:block"
          >
            Sign Up
          </Link>
          <Link
            hidden={!store.token}
            to="/profile"
            className="inline-flex gap-4 items-center py-2 px-4 border border-brand-primary/15 rounded-full"
          >
            <p className="inline-flex gap-2 items-center">
              <BsFillPersonFill />
              <span>
                {store.user?.firstName} {store.user?.lastName}
              </span>
            </p>
            <BsChevronDown size={14} />
          </Link>
        </section>
      </div>
    </div>
  );
};
