import { useState } from "react";
import { CiBookmark } from "react-icons/ci";
import { MdSort } from "react-icons/md";

export const Jobs = () => {
  return (
    <div className="px-5 py-10 flex flex-col gap-5">
      <section className="flex items-center justify-between">
        <h2>Recommended jobs</h2>
        <button className="flex items-center gap-5">
          <span>Sort by: Last updated</span>
          <MdSort size={20} />
        </button>
      </section>
      <section className="grid grid-cols-3 gap-10">
        {Array.from({ length: 10 }).map((_, i) => (
          <JobCard key={i} />
        ))}
      </section>
    </div>
  );
};

const JobCard = () => {
  const [random] = useState(() => Math.floor(Math.random() * 5));

  console.log(random);

  return (
    <div className="border border-gray-300 rounded-xl p-2 flex flex-col gap-3">
      <section className="flex flex-col gap-4 bg-orange-200 p-4 rounded-xl">
        <div className="flex items-stretch justify-between">
          <p className="bg-white flex items-center px-4 rounded-full">
            20 May, 2023
          </p>
          <button className="h-10 aspect-square flex items-center justify-center rounded-full bg-white">
            <CiBookmark size={20} />
          </button>
        </div>
        <p>Amazon</p>
        <h3>Senior UI/UX Designer</h3>
        <div className="flex items-center flex-wrap gap-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <span
              key={i}
              className="border border-taupe-600 px-4 py-1 rounded-full"
            >
              Part time
            </span>
          ))}
        </div>
      </section>
      <section className="flex items-center justify-between p-4">
        <aside className="flex flex-col gap-2">
          <p className="font-semibold">$250/hr</p>
          <p>San Francisco, CA</p>
        </aside>
        <button className="bg-taupe-900 text-white rounded-full py-2 px-5">
          Details
        </button>
      </section>
    </div>
  );
};
