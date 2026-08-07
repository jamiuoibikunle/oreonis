import { useEffect, useRef, useState } from "react";
import { CiSearch } from "react-icons/ci";
import { useDispatch, useSelector } from "react-redux";
import { handleSearchInput } from "../store/search";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { BsChevronDown, BsFillPersonFill } from "react-icons/bs";
import type { RootState } from "../store";
import "@/styles/hamburger.min.css";

type IHeaderThemeName = "main" | "auth";

interface IHeaderThemeStyles {
  background: string;
  foreground: string;
  hamburger: string;
}

interface IHeader {
  searchable?: boolean;
  underlined?: boolean;
  theme?: IHeaderThemeName;
}

export const Header = ({ searchable, underlined, theme = "main" }: IHeader) => {
  const dispatch = useDispatch();
  const timeout = useRef(0);

  const store = useSelector((state: RootState) => state.user);
  const [searchParams] = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const hamburger = useRef<HTMLButtonElement>(null);

  const themes: Record<IHeaderThemeName, IHeaderThemeStyles> = {
    main: {
      background: "bg-purple-50",
      hamburger: "bg-black before:bg-black after:bg-black",
      foreground: "text-black",
    },
    auth: {
      background: "bg-purple-50",
      hamburger: isOpen
        ? "bg-black before:bg-black after:bg-black"
        : "bg-white before:bg-white after:bg-white",
      foreground: isOpen ? "text-brand-primary" : "text-white",
    },
  };

  useEffect(() => {
    hamburger.current?.classList.toggle("is-active", isOpen);
    window.document.body.style.overflow = isOpen ? "hidden" : "unset";
  }, [isOpen]);

  const triggerComingShortly = () =>
    toast("Feature coming soon", { position: "bottom-left" });

  return (
    <div className="block">
      <div
        className={`fixed flex xl:hidden flex-col items-center justify-center gap-5 h-dvh w-dvw inset-0 z-10 transition-all duration-500 p-10 py-52  ${themes[theme]?.background} text-black`}
        style={{ transform: isOpen ? "translateX(0%)" : `translateX(100%)` }}
      >
        <Link to="/">Home</Link>
        <Link to="/">Pricing</Link>
        <Link to="/">Blog</Link>
        <Link to="/">Contact</Link>
        <Link to="/">For Recruiters</Link>
        <span className="flex-1"></span>
        <Link to="/auth/login" hidden={store.token != ""}>
          Sign In
        </Link>
        <Link to="/auth/signup" hidden={store.token != ""}>
          Get Started
        </Link>
        <Link to="/profile" hidden={store.token == ""}>
          Profile
        </Link>
      </div>

      <div
        className={`flex flex-col xl:flex-row items-center justify-between gap-x-32 gap-y-5  text-gray-900 px-5 py-2 *:shrink-0 ${themes[theme]?.foreground}`}
        style={{
          borderBottom: underlined ? "1px solid #eff6ff" : "",
        }}
      >
        <section className="flex items-center justify-between w-full xl:w-fit z-20">
          <p className={`flex items-center gap-5 ${themes[theme].foreground}`}>
            <img
              src={theme == "auth" && !isOpen ? "/logo-white.svg" : "/logo.svg"}
            />
            <span>Oreonis</span>
          </p>
          <button
            ref={hamburger}
            className="hamburger hamburger--collapse block xl:hidden"
            type="button"
            onClick={() => setIsOpen(!isOpen)}
          >
            <span className="hamburger-box">
              <span
                className={`hamburger-inner ${themes[theme].hamburger}`}
              ></span>
            </span>
          </button>
        </section>
        <section className="hidden xl:flex items-center gap-10">
          <Link to="/">Jobs</Link>
          <button onClick={triggerComingShortly}>Scholarships</button>
          <button onClick={triggerComingShortly}>Saved</button>
        </section>
        <section
          className="inline-flex flex-1 gap-5 bg-brand-primary/5 rounded-md xl:rounded-full p-5 xl:py-3"
          hidden={!searchable}
        >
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
            className="hidden xl:inline-flex gap-4 items-center py-2 px-4 border border-brand-primary/15 rounded-full"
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
