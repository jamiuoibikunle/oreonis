import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { CiSearch } from "react-icons/ci";
import ReactHtmlParser from "react-html-parser";
import { endpoints } from "../endpoints";
import { useSearchParams } from "react-router-dom";
import type { Job } from "../types";
// import { useDispatch, useSelector } from "react-redux";
// import type { RootState } from "../store";

export const SearchModal = () => {
  const [params, setParams] = useSearchParams();

  const [domain, setDomain] = useState("general");

  const [search, setSearch] = useState(params.get("search") || "");
  const [loading, setLoading] = useState(false);

  const [page] = useState(1);
  const [limit] = useState(100);
  const [results, setResults] = useState<Job[]>([]);

  const [selected] = useState<Job>();

  const timeout = useRef<number | undefined>(undefined);

  // const store = useSelector((state: RootState) => state.search);
  // const dispatch = useDispatch();

  const handleSearch = () => {
    clearTimeout(timeout.current);
    timeout.current = setTimeout(async () => {
      setParams(
        [
          ["search", search],
          ["page", page.toString()],
          ["limit", limit.toString()],
        ],
        { replace: true },
      );
    }, 1000) as unknown as number;
  };

  useEffect(() => {
    const handleSelected = () => {
      // setSelected(results.find((item) => item.id == store.id));
    };
    handleSelected();
  }, [results]);

  useEffect(handleSearch, [search, page, limit, setParams]);

  useEffect(() => {
    const handleFetch = async () => {
      try {
        setLoading(true);
        setResults([]);

        const { data } = await axios.get(endpoints.base + "/api/jobs", {
          params: {
            page: params.get("page") || 1,
            limit: params.get("limit") || 100,
            search: params.get("search") || "",
          },
        });

        setResults(data.data);
      } catch (err: unknown) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    handleFetch();
  }, [params]);

  return (
    <div className="flex flex-col gap-4 p-10">
      <section className="inline-flex gap-4 p-4 w-full border-b border-gray-300">
        <CiSearch size={28} />
        <input
          placeholder="Search"
          defaultValue={search}
          className="focus:outline-0 w-full"
          onChange={(e) => setSearch(e.target.value)}
        />
      </section>
      <div className="grid grid-cols-2">
        <section>
          <div className="p-4 flex flex-col gap-4">
            <p>What can we help you find?</p>
            <section className="inline-flex gap-5">
              {["General", "Jobs", "Scholarships"].map((item, index) => (
                <button
                  key={index}
                  className="py-2 px-5 border border-gray-300 rounded-xl"
                  style={{
                    backgroundColor:
                      item.toLowerCase() == domain ? "#e5e7eb" : "",
                  }}
                  onClick={() => setDomain(item.toLowerCase())}
                >
                  {item}
                </button>
              ))}
            </section>
          </div>

          <div className="p-4 flex flex-col gap-4 max-h-172 overflow-auto">
            {search.trim().length == 0 ? (
              <p>Showing: {results.length}</p>
            ) : (
              <p>Showing results for: {search}</p>
            )}

            {loading
              ? Array.from({ length: 10 }).map((_, index) => (
                  <div
                    key={index}
                    className="w-full h-36 bg-gray-300 shrink-0 animate-pulse"
                  ></div>
                ))
              : results.map((item, index) => (
                  <div
                    // onClick={() => dispatch(setId(item.id))}
                    key={index}
                    className="cursor-pointer inline-flex gap-4 items-center p-4 rounded-md"
                    style={
                      {
                        // backgroundColor: store.id == item.id ? "#d1d5dc" : "",
                      }
                    }
                  >
                    <section className="flex flex-col justify-between">
                      <span className="line-clamp-1 text-cyan-700">
                        {item.title}
                      </span>
                      <span className="text-lg">{item.company}</span>
                      <span>
                        {item.city}, {item.country}
                      </span>
                      <span>
                        Posted on{" "}
                        {new Date(item.date_posted).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          },
                        )}
                      </span>
                    </section>
                  </div>
                ))}
          </div>
        </section>
        <div className="overflow-auto max-h-200 p-5">
          {!selected ? (
            <p className="flex items-center justify-center h-full p-5">
              Any job you select on the left will be displayed here
            </p>
          ) : (
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-4">
                <p className="text-xl font-semibold">{selected.title}</p>
                <p className="inline-flex gap-4 items-center">
                  <span>{selected.company}</span>
                  <span className="aspect-square h-1 bg-black rounded-full"></span>
                  <span>
                    {selected.city}, {selected.country}
                  </span>
                </p>
                <p>
                  Posted{" "}
                  {new Date(selected.date_posted).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <section className="inline-flex gap-4">
                  <button className="py-2 px-8 border border-blue-500 text-blue-500 rounded-md">
                    Save
                  </button>
                  <a
                    href={selected.url}
                    target="_blank"
                    className="py-2 px-8 bg-blue-500 text-white rounded-md"
                  >
                    Apply
                  </a>
                </section>
              </div>
              <div className="grid grid-cols-3 *:p-4 *:not-first:border-l *:border-y *:border-gray-300">
                <section className="flex flex-col gap-3">
                  <p>Qualifications</p>
                  <ul>
                    <li>{selected.qualifications || "Unspecified"}</li>
                  </ul>
                </section>
                <section className="flex flex-col gap-3">
                  <p>Company</p>
                  <ul>
                    <li>{selected.company}</li>
                    <li>{selected.job_location_type || "Remote"}</li>
                  </ul>
                </section>
                <section className="flex flex-col gap-3">
                  <p>Skills</p>
                  <ul>
                    <li>{selected.skills || "Unspecified"}</li>
                  </ul>
                </section>
              </div>
              <div className="grid grid-cols-3 gap-y-5 gap-x-16">
                <p className="col-span-3 text-xl">Job description</p>
                <section className="col-span-2 description">
                  {ReactHtmlParser(selected.description.replaceAll("<br>", ""))}
                </section>
                <section className="flex flex-col gap-10">
                  <div>
                    <p className="text-xl">Seniority Level</p>
                    <p>{selected.qualifications || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xl">Industry</p>
                    <p>-</p>
                  </div>
                  <div>
                    <p className="text-xl">Employment Type</p>
                    <p>{selected.employment_type}</p>
                  </div>
                </section>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
