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
import { useNavigate } from "react-router-dom";
import { parseDatesAsPayload } from "@/utils/dates";
import { setToken, setUser } from "@/store/user";
import type { Job } from "@/types";

export const Jobs = () => {
  const searchSelector = useSelector((state: RootState) => state.search);
  const dispatch = useDispatch();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [, setTotal] = useState(0);
  const [, setLoading] = useState(true);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const fetchAccount = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;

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
      } finally {
        setLoading(false);
        setStep(1);
      }
    };

    fetchAccount();
  }, []);

  useEffect(() => {
    const fetchJobs = async () => {
      if (step != 1) return;

      const token = localStorage.getItem("token");

      const { data } = await axios.get(endpoints.base + "/api/v1/jobs/feed", {
        params: {
          page: searchSelector.page,
          limit: searchSelector.limit,
          search: searchSelector.search,
        },
        headers: {
          Authorization: "Bearer " + token,
        },
      });

      setJobs(data.data);
      setTotal(data.total);

      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    fetchJobs();
  }, [searchSelector, step]);

  return (
    <div className="min-h-dvh">
      <ToastContainer />
      <Header />
      <div className="flex-1 p-5 flex gap-5">
        <section
          className="bg-white rounded-md border border-gray-200 w-full lg:max-w-60 xl:max-w-80 flex-1 flex flex-col gap-4 hover:opacity-50 duration-150 cursor-not-allowed"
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
        <section className="flex-1 grid grid-cols-3 gap-4">
          {jobs.map((job, key) => (
            <JobCard job={job} key={key} />
          ))}

          <CallToAction />
          <div className="p-5 bg-white col-span-3 inline-flex gap-5 justify-between">
            <button
              onClick={() =>
                dispatch(handlePageChange(Math.max(searchSelector.page - 1, 1)))
              }
            >
              Prev
            </button>
            <p>
              Showing {(searchSelector.page - 1) * searchSelector.limit + 1} -{" "}
              {searchSelector.page * searchSelector.limit} of many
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

const CallToAction = () => {
  return (
    <div className="p-5 col-start-3 row-start-1 bg-brand-primary text-white flex flex-col justify-around gap-4 rounded-md">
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

  const navigate = useNavigate();

  return (
    <div className="cursor-pointer bg-white border border-gray-200 rounded-md p-4 flex flex-col gap-5">
      <section className="flex items-center gap-4">
        <PiStackSimpleFill size={20} />
        <div className="w-full">
          <button
            onClick={() => {
              navigate({
                pathname: "/jobs/" + job.id,
                search: "?return=" + location.pathname,
              });
            }}
            className="font-semibold text-left"
          >
            <span className="line-clamp-1">{job.title}</span>
          </button>
          <p className="line-clamp-1">{job.company}</p>
        </div>
        <button className="p-3">
          <BsBookmark size={20} />
        </button>
      </section>
      <section className="flex items-center gap-3">
        <GoLocation size={20} />
        <p>
          {!job.city && !job.country
            ? "Remote"
            : job.city && `${job.city}, ` + job.country}
        </p>
      </section>
      <section className="flex items-center gap-3">
        <div className="inline-flex items-center gap-3">
          <MdWorkOutline size={20} />
          <p className="line-clamp-1">
            {job.qualifications || "Experience unspecified"}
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
