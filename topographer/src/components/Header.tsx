import { CiCompass1, CiSearch } from "react-icons/ci";
import { useDispatch } from "react-redux";
import { openModal } from "../store/modal";
import { useSearchParams } from "react-router-dom";

export const Header = () => {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();

  return (
    <div className="bg-taupe-900 text-white p-5 flex items-center justify-between gap-20">
      <p className="flex items-center gap-5">
        <CiCompass1 size={30} />
        <span>Topographer</span>
      </p>
      <section className="flex items-center gap-10">
        <a href="/">Find job</a>
        <a href="/">Messages</a>
        <a href="/">Hiring</a>
        <a href="/">Community</a>
        <a href="/">FAQ</a>
      </section>
      <section className="flex items-center gap-5">
        <button
          className="h-10 aspect-square flex items-center justify-center border border-white/25 rounded-full p-1 text-white/85"
          onClick={() => {
            dispatch(openModal("search"));
            setParams({ search: "" }, { replace: true });
          }}
        >
          <CiSearch size={25} />
        </button>
      </section>
    </div>
  );
};
