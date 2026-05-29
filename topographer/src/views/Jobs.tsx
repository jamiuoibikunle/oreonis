import axios from "axios";
import { useEffect, useState } from "react";
import { CiBookmark } from "react-icons/ci";
import { MdSort } from "react-icons/md";
import { ENDPOINTS } from "../utils/endpoints.config";

export const Jobs = () => {
  const [data, setData] = useState<Job[]>([]);
  // const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleFetch = async () => {
      try {
        const { data } = await axios.get(ENDPOINTS.JOB_ENDPOINT);
        setData(data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        // setLoading(false);
      }
    };

    handleFetch();
  }, []);
  return (
    <div className="px-5 py-10 flex gap-5 relative h-screen">
      <div className="flex flex-col gap-5 w-full max-w-70 shrink-0">
        <div className="w-full p-5 bg-taupe-900 text-white rounded-xl">
          <h2 className="py-20 text-3xl leading-snug font-medium">
            Get your next profession with Topographer
          </h2>
          <button className="bg-cyan-300 text-black p-3 w-full rounded-full">
            Learn More
          </button>
        </div>
        <div className="flex flex-col gap-5">
          <h3>Filters</h3>
          <div className="flex flex-col gap-5">
            <p>Working schedule</p>
            {[
              "Full time",
              "Part time",
              "Internship",
              "Project work",
              "Volunteering",
            ].map((item, index) => (
              <label className="flex items-center gap-5" key={index}>
                <input
                  type="checkbox"
                  className="w-5 h-5 appearance-none rounded border-2 border-gray-300 checked:bg-taupe-900 checked:border-taupe-900 cursor-pointer focus:ring-2 focus:ring-taupe-900 focus:ring-offset-0"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-col gap-5">
            <p>Employment type</p>
            {[
              "Full day",
              "Flexible schedule",
              "Shift work",
              "Distant work",
            ].map((item, index) => (
              <label className="flex items-center gap-5" key={index}>
                <input
                  type="checkbox"
                  className="w-5 h-5 appearance-none rounded border-2 border-gray-300 checked:bg-taupe-900 checked:border-taupe-900 cursor-pointer focus:ring-2 focus:ring-taupe-900 focus:ring-offset-0"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-5">
        <section className="flex items-center justify-between">
          <h2>Recommended jobs</h2>
          <button className="flex items-center gap-5">
            <span>Sort by: Last updated</span>
            <MdSort size={20} />
          </button>
        </section>
        <section className="grid grid-cols-3 gap-10 overflow-auto pb-60">
          {data.map((job, i) => (
            <JobCard key={i} job={job} />
          ))}
        </section>
      </div>
    </div>
  );
};

const JobCard = ({ job }: { job: Job }) => {
  const [random] = useState(() =>
    Math.random().toString(16).slice(2, 8).padEnd(6, "0"),
  );

  const handleFormat = (currency: string, value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(value);

  return (
    <div className="border border-gray-300 rounded-xl p-2 flex flex-col gap-3">
      <section
        className="flex flex-col gap-4 p-4 rounded-xl"
        style={{ backgroundColor: "#" + random + "30" }}
      >
        <div className="flex items-stretch justify-between">
          <p className="bg-white flex items-center px-4 rounded-full">
            {new Date(job.date_posted).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </p>
          <button className="h-10 aspect-square flex items-center justify-center rounded-full bg-white">
            <CiBookmark size={20} />
          </button>
        </div>
        <p>{job.company}</p>
        <h3>{job.title}</h3>
        <div
          className="description line-clamp-5"
          dangerouslySetInnerHTML={{ __html: job.description }}
        ></div>
      </section>
      <section className="flex items-center justify-between p-4">
        <aside className="flex flex-col gap-2">
          <p className="font-semibold">
            {job.salary_currency.length == 0
              ? ""
              : handleFormat(job.salary_currency, job.salary_min) +
                " - " +
                handleFormat(job.salary_currency, job.salary_max) +
                "/" +
                job.salary_period}
          </p>
          <p>
            <span>Expires: </span>
            <span>
              {new Date(job.valid_through).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </p>
        </aside>
        <a
          href={job.url}
          target="_blank"
          className="bg-taupe-900 text-white rounded-full py-2 px-5"
        >
          Details
        </a>
      </section>
    </div>
  );
};
