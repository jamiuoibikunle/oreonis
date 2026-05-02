import { CiCompass1, CiSettings } from "react-icons/ci";
import { GoBell } from "react-icons/go";

export const Header = () => {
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
        <button className="h-10 aspect-square flex items-center justify-center border border-white/25 rounded-full p-1 text-white/85">
          <GoBell size={20} />
        </button>
        <button className="h-10 aspect-square flex items-center justify-center border border-white/25 rounded-full p-1 text-white/85">
          <CiSettings size={25} />
        </button>
      </section>
    </div>
  );
};
