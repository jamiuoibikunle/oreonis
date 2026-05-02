import { CiSearch } from "react-icons/ci";
import { IoChevronDownSharp } from "react-icons/io5";

export const Filter = () => {
  return (
    <div className="bg-taupe-900 text-white px-5 py-12 grid grid-cols-5 border-t border-white/25">
      {["Designer", "Work location", "Experience", "Per month"].map(
        (title, i) => (
          <section
            key={i}
            className="px-16 w-full flex items-center justify-center gap-5 border-r border-white/25"
          >
            <span className="h-10 aspect-square flex items-center justify-center border rounded-full border-white/25">
              <CiSearch />
            </span>
            <button className="w-full flex items-center justify-between">
              <span>{title}</span>
              <IoChevronDownSharp size={20} />
            </button>
          </section>
        ),
      )}
      <section className="px-16 flex flex-col items-center gap-5">
        <p className="w-full flex justify-between">
          <span>Salary range</span>
          <span>$1,200 - $20,000</span>
        </p>
        <div className="h-1 w-full rounded-full relative bg-white/25">
          <span className="h-full bg-cyan-300 absolute inset-y-0 left-5 right-20"></span>
          <span className="bg-cyan-300 h-3 aspect-square absolute -top-1 left-5 rounded-full"></span>
          <span className="bg-cyan-300 h-3 aspect-square absolute -top-1 right-20 rounded-full"></span>
        </div>
      </section>
    </div>
  );
};
