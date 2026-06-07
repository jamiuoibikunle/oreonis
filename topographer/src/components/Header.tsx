import { useRef } from "react";
import { CiCompass1, CiSearch } from "react-icons/ci";
import { useDispatch } from "react-redux";
import { handleSearchInput } from "../store/search";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

export const Header = () => {
  const dispatch = useDispatch();
  const timeout = useRef(0);

  const [searchParams] = useSearchParams();

  const triggerComingShortly = () =>
    toast("Feature coming soon", { position: "bottom-left" });

  return (
    <div className="bg-white text-gray-900 px-5 py-2 flex items-center justify-between gap-32 sticky top-0 *:shrink-0 z-20 border-b border-blue-50">
      <p className="flex items-center gap-5 text-blue-500">
        <CiCompass1 size={30} />
        <span className="font-semibold">Topographer</span>
      </p>
      <section className="flex items-center gap-10">
        <button onClick={triggerComingShortly}>Jobs</button>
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
        <button onClick={triggerComingShortly}>Login</button>
        <button onClick={triggerComingShortly}>Sign Up</button>
      </section>
    </div>
  );
};
