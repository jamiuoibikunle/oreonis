import { BsBookmark, BsShare, BsX } from "react-icons/bs";
import { Header } from "../components/Header";
import { useEffect, useState } from "react";
import { PiStackSimpleFill } from "react-icons/pi";
import { GoLocation } from "react-icons/go";
import ReactHtmlParser from "react-html-parser";
import axios from "axios";
import { endpoints } from "../endpoints";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Job as JobType } from "../types";

export const Job = () => {
  const navigate = useNavigate();

  const params = useParams();
  const [searchParams] = useSearchParams();

  const [job, setJob] = useState<JobType>();
  const [similarJobs, setSimilarJobs] = useState<JobType[]>([]);

  useEffect(() => {
    const fetchJob = async () => {
      const { data }: { data: { data: JobType } } = await axios.get(
        endpoints.base + "/api/jobs/" + params.id,
      );

      setJob(data.data);
    };

    fetchJob();
  }, [params]);

  useEffect(() => {
    const fetchSimilarJobs = async () => {
      if (!job?.title) return;

      const title = job.title.replaceAll(/[&-:,!()*^]/g, " ");

      const { data } = await axios.get(endpoints.base + "/api/jobs", {
        params: {
          search: title,
          page: 1,
          limit: 10,
        },
      });

      setSimilarJobs(data.data.filter(({ id }: JobType) => id != params.id));
    };

    fetchSimilarJobs();
  }, [job, params.id]);

  return (
    <div className="relative bg-white">
      <Header />
      <div className="h-dvh w-full absolute inset-0 bg-black/30 z-20">
        <button
          className="absolute top-5 right-5 bg-white h-10 aspect-square rounded-full flex items-center justify-center"
          onClick={() =>
            navigate(searchParams.get("return") || "/", { replace: true })
          }
        >
          <BsX size={28} />
        </button>
        <div className="absolute inset-0 top-20 bg-white rounded-t-3xl py-10 px-20 grid grid-cols-3 gap-10 overflow-auto maxh-h-[calc(100dvh-80px)]">
          <section className="col-span-2 flex flex-col gap-5">
            <section className="flex gap-10 justify-between items-center">
              <h1 className="text-2xl">{job?.title}</h1>
              <button
                className="bg-brand-primary text-white h-fit py-3 px-5 rounded-md"
                onClick={() => window.open(job?.url)}
              >
                <span className="line-clamp-1">Apply Now</span>
              </button>
              <button className="h-13 aspect-square rounded-md border border-brand-primary/15 flex items-center justify-center">
                <BsBookmark />
              </button>
              <button className="h-13 aspect-square rounded-md border border-brand-primary/15 flex items-center justify-center">
                <BsShare />
              </button>
            </section>
            <section className="flex flex-col gap-3">
              <section className="flex items-center gap-3">
                <p>{job?.company}</p>
                <GoLocation size={20} />
                <p>
                  {job?.city && `${job?.city}, `} {job?.country}
                </p>
              </section>
              <div className="inline-flex gap-4">
                <p className="bg-brand-primary/15 px-3 py-2 rounded-md">
                  {job?.employment_type}
                </p>
                <p className="bg-brand-primary/15 px-3 py-2 rounded-md">
                  {job?.qualifications}
                </p>
                <p className="bg-brand-primary/15 px-3 py-2 rounded-md">
                  {new Date(job?.valid_through || "").toLocaleDateString(
                    "en-US",
                    {
                      year: "numeric",
                      month: "short",
                      day: "2-digit",
                    },
                  )}
                </p>
              </div>
            </section>
            <section className="description">
              <p>About this role</p>
              {ReactHtmlParser((job?.description || "").replaceAll("<br>", ""))}
            </section>
          </section>
          <section className="flex flex-col gap-5">
            <p>Similar Jobs</p>
            {similarJobs.length ? (
              similarJobs.map((similar, i) => (
                <div
                  key={i}
                  className="p-4 rounded-md border border-gray-200 flex flex-col gap-3"
                >
                  <section className="flex items-center gap-4">
                    <PiStackSimpleFill size={20} />
                    <div className="w-full">
                      <a
                        className="font-semibold line-clamp-1"
                        href={`/jobs/${similar.id}`}
                      >
                        {similar?.title}
                      </a>
                      <p className="line-clamp-1">{similar?.company}</p>
                    </div>
                    <button className="p-3">
                      <BsBookmark size={20} />
                    </button>
                  </section>
                  <section className="inline-flex gap-4">
                    <p className="bg-brand-primary/15 px-3 py-2 rounded-md">
                      {similar.employment_type || "Unspecified"}
                    </p>
                    <p className="bg-brand-primary/15 px-3 py-2 rounded-md">
                      {similar.job_location_type.length ? "Remote" : "Onsite"}
                    </p>
                    <p className="bg-brand-primary/15 px-3 py-2 rounded-md">
                      {similar.qualifications}
                    </p>
                  </section>
                </div>
              ))
            ) : (
              <div>Could not find a similar match for this job</div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
