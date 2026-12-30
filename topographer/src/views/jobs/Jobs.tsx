import { BsBookmark, BsChevronDown } from "react-icons/bs";
import { Header } from "@/components/Header";
import { GoLocation } from "react-icons/go";
import { MdWorkOutline } from "react-icons/md";
import { CiMoneyCheck1 } from "react-icons/ci";
import { PiStackSimpleFill } from "react-icons/pi";
import { useEffect, useState } from "react";
import { endpoints } from "@/endpoints";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/store";
import { handlePageChange } from "@/store/search";
import { toast, ToastContainer } from "react-toastify";
import { Link } from "react-router-dom";
import { parseDatesAsPayload } from "@/utils/dates";
import { setToken, setUser } from "@/store/user";
import type { Job, Role } from "@/types";

export const Jobs = () => {
  const searchSelector = useSelector((state: RootState) => state.search);
  const dispatch = useDispatch();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [accountRoles, setAccountRoles] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);

  const fetchAccount = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("token is undefined");

      const { data } = await axios.get(endpoints.base + "/api/v1/account", {
        headers: { Authorization: "Bearer " + token },
      });

      dispatch(
        setUser({
          firstName: data?.data?.first_name,
          lastName: data?.data?.last_name,
          email: data?.data?.email,
        }),
      );

      dispatch(setToken(token || ""));
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message || err?.message, {
          position: "bottom-left",
        });
      }
    }
  };

  const fetchAccountRoles = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("token is undefined");

      const { data } = await axios.get(
        endpoints.base + "/api/v1/account/roles",
        {
          headers: { Authorization: "Bearer " + token },
        },
      );

      const roles = data?.data?.map((d: Role) => d.title);
      setAccountRoles(roles);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message || err?.message, {
          position: "bottom-left",
        });
      }
    }
  };

  useEffect(() => {
    const fetchAll = async () => {
      try {
        await Promise.all([fetchAccount(), fetchAccountRoles()]);
      } catch (error) {
        console.log("Failed to fetch account data", error);
      } finally {
        setStep(1);
      }
    };

    fetchAll();
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        if (step != 1) return;

        const { data } = await axios.get(endpoints.base + "/api/v1/jobs/feed", {
          params: {
            page: searchSelector.page,
            size: searchSelector.size,
            search: searchSelector.search || accountRoles.join(", "),
          },
        });

        setJobs(data.data || []);

        window.scrollTo({ top: 0, behavior: "smooth" });
        setLoading(false);
      } catch (error) {
        console.log("Failed to fetch jobs", error);
      }
    };

    fetchJobs();
  }, [searchSelector, step, accountRoles]);

  return (
    <div className="min-h-dvh">
      <ToastContainer />
      <Header searchable={true} />
      <div className="flex-1 p-5 flex flex-col xl:flex-row gap-5">
        <Filters />
        <section
          hidden={!loading}
          className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-6 xl:gap-4"
        >
          {Array(12)
            .fill(null)
            .map((_, index) => (
              <div
                key={index}
                className="bg-white min-h-40 animate-pulse shadow"
              ></div>
            ))}
        </section>
        <section
          hidden={loading}
          className="flex-1 grid grid-cols-1 xl:grid-cols-3 gap-6 xl:gap-4"
        >
          {jobs.map((job, key) => (
            <JobCard job={job} key={key} />
          ))}

          <CallToAction />
          <div className="p-5 bg-white xl:col-span-3 inline-flex gap-5 justify-between">
            <button
              onClick={() =>
                dispatch(handlePageChange(Math.max(searchSelector.page - 1, 1)))
              }
            >
              Prev
            </button>
            <p>
              Showing {(searchSelector.page - 1) * searchSelector.size + 1} -{" "}
              {searchSelector.page * searchSelector.size}
            </p>
            <button
              onClick={() =>
                dispatch(
                  handlePageChange(Math.min(searchSelector.page + 1, 10)),
                )
              }
            >
              Next
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

const Filters = () => {
  return (
    <section
      className="flex-1 hidden xl:flex flex-col gap-4 bg-white rounded-md border border-gray-200 w-full lg:max-w-60 xl:max-w-80 hover:opacity-50 duration-150 cursor-not-allowed"
      onClick={(e) => {
        e.preventDefault();
        toast("Filters coming soon", { position: "bottom-left" });
      }}
    >
      <div className="p-6 flex items-center justify-between border-b border-gray-200">
        <p className="font-semibold">Filters</p>
        <button className="text-brand-primary">Reset</button>
      </div>
      <div className="border-b border-gray-200 py-6 flex flex-col gap-5">
        <button className="w-full px-6 flex items-center justify-between">
          <p>Salary Range</p>
          <BsChevronDown size={20} className="rotate-180" />
        </button>
        <div className="flex flex-col gap-5 px-6">
          <section className="inline-grid grid-cols-2 gap-5 items-center">
            <div className="p-3 bg-brand-primary/5 border border-brand-primary/15 rounded-md">
              <p>Min.</p>
              <input
                type="text"
                name="min"
                id="min"
                defaultValue="$80k"
                className="w-full focus:border-none focus:outline-none"
              />
            </div>
            <div className="p-3 bg-brand-primary/5 border border-brand-primary/15 rounded-md">
              <p>Max.</p>
              <input
                type="text"
                name="min"
                id="min"
                defaultValue="$300k"
                className="w-full focus:border-none focus:outline-none"
              />
            </div>
          </section>
        </div>
      </div>
      <div className="border-b border-gray-200 py-6 flex flex-col gap-5">
        <button className="w-full px-6 flex items-center justify-between">
          <p>Job Type</p>
          <BsChevronDown size={20} className="rotate-180" />
        </button>
        <div className="flex flex-col gap-5 px-6">
          <div className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="Full-time"
              id="full-time"
              className="appearance-none w-5 aspect-square border border-brand-primary/15 rounded-xs checked:border-brand-primary checked:bg-brand-primary"
            />
            <label htmlFor="full-time">Full-time</label>
          </div>
          <div className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="Internship"
              id="internship"
              className="appearance-none w-5 aspect-square border border-brand-primary/15 rounded-xs checked:border-brand-primary checked:bg-brand-primary"
            />
            <label htmlFor="internship">Internship</label>
          </div>
          <div className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="Part-time"
              id="part-time"
              className="appearance-none w-5 aspect-square border border-brand-primary/15 rounded-xs checked:border-brand-primary checked:bg-brand-primary"
            />
            <label htmlFor="part-time">Part-time</label>
          </div>
        </div>
      </div>
    </section>
  );
};

const CallToAction = () => {
  return (
    <div className="w-full p-5 row-start-3 xl:col-start-3 xl:row-start-1 bg-brand-primary text-white flex flex-col justify-around gap-4 rounded-md">
      <p className="font-semibold">Never Miss The Latest Jobs</p>
      <p>
        Be the first to get latest jobs right to your inbox. We'll send you the
        latest and greatest jobs that match your criteria everyday
      </p>
      <button
        className="bg-white text-brand-primary p-4 rounded-md"
        onClick={() =>
          toast("Job alert coming soon", { position: "bottom-left" })
        }
      >
        Keep me updated
      </button>
    </div>
  );
};

const JobCard = ({ job }: { job: Job }) => {
  const datesPayload = parseDatesAsPayload(
    new Date(job.valid_through),
    new Date(job.date_posted),
  );

  return (
    <div className="cursor-pointer bg-white border border-gray-200 rounded-md p-4 flex flex-col gap-5">
      <section className="flex items-center gap-4">
        <PiStackSimpleFill size={20} className="hidden xl:block" />
        <div className="w-full">
          <Link to={`/jobs/${job.id}`} className="font-semibold text-left">
            <span className="line-clamp-1">{job.title}</span>
          </Link>
          <p className="line-clamp-1">{job.company}</p>
        </div>
        <button className="p-3">
          <BsBookmark size={20} />
        </button>
      </section>
      <section className="hidden xl:flex items-center gap-3">
        <GoLocation size={20} />
        <p>
          {job.city.trim() == ""
            ? "Remote"
            : job.city && `${job.city}, ` + job.country}
        </p>
      </section>
      <section className="hidden xl:flex items-center gap-3">
        <div className="inline-flex items-center gap-3">
          <MdWorkOutline size={20} />
          <p className="line-clamp-1">
            {job.qualifications == "Unspecified" || !job.qualifications
              ? "Experience unspecified"
              : job.qualifications}
          </p>
        </div>
        <div className="inline-flex items-center gap-3">
          <CiMoneyCheck1
            size={20}
            style={{
              visibility:
                job.salary_max > 0 || job.salary_min > 0 ? "visible" : "hidden",
            }}
          />
          <p className="line-clamp-1">
            {job.salary_min > 0 &&
              `${new Intl.NumberFormat("en-US", { currency: job.salary_currency || "NGN", style: "currency" }).format(job.salary_min)} - `}{" "}
            {job.salary_max > 0 &&
              new Intl.NumberFormat("en-US", {
                currency: job.salary_currency,
              }).format(job.salary_max)}
          </p>
        </div>
      </section>
      <section className="relative w-full bg-brand-primary/15 h-2 rounded-full overflow-clip">
        <div
          className="absolute inset-0 rounded-full bg-brand-primary"
          style={{
            visibility: isNaN(datesPayload.delta) ? "hidden" : "visible",
            width: `${datesPayload.delta * 100}%`,
          }}
        ></div>
      </section>
      <section className="flex items-center justify-between">
        <p style={{ color: !datesPayload.closed ? "" : "#995bd1" }}>
          {!datesPayload.closed
            ? `${datesPayload.remaining} days to go`
            : "Position closed"}
        </p>
        <p>
          Posted{" "}
          {new Date(job.date_posted).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "2-digit",
          })}
        </p>
      </section>
    </div>
  );
};
