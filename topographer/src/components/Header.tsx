import { useRef } from "react";
import { CiCompass1, CiSearch } from "react-icons/ci";
import { useDispatch, useSelector } from "react-redux";
import { handleSearchInput } from "../store/search";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { BsChevronDown, BsFillPersonFill } from "react-icons/bs";
import type { RootState } from "../store";

export const Header = () => {
  const dispatch = useDispatch();
  const timeout = useRef(0);

  const store = useSelector((state: RootState) => state.user);

  const [searchParams] = useSearchParams();

  const triggerComingShortly = () =>
    toast("Feature coming soon", { position: "bottom-left" });

  return (
    <div className="bg-white text-gray-900 px-5 py-2 flex items-center justify-between gap-32 sticky top-0 *:shrink-0 z-20 border-b border-blue-50">
      <p className="flex items-center gap-5 text-blue-500">
        <CiCompass1 size={30} />
        <span className="font-semibold">Oreonis</span>
      </p>
      <section className="flex items-center gap-10">
        <Link to="/">Jobs</Link>
        <button onClick={triggerComingShortly}>Scholarships</button>
        <button onClick={triggerComingShortly}>Saved</button>
      </section>
      <section className="flex-1 inline-flex gap-5 bg-blue-50 rounded-full py-3 px-5">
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
        <Link hidden={store.token ? true : false} to="/auth/login">
          Login
        </Link>
        <Link hidden={store.token ? true : false} to="/auth/signup">
          Sign Up
        </Link>
        <Link
          hidden={!store.token ? true : false}
          to="/profile"
          className="inline-flex gap-4 items-center py-2 px-4 border border-blue-100 rounded-full"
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
  );
};
