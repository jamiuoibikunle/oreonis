import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { CiSearch } from "react-icons/ci";
import ReactHtmlParser from "react-html-parser";
import { endpoints } from "../endpoints";
import { useSearchParams } from "react-router-dom";

export const SearchModal = () => {
  const [params, setParams] = useSearchParams();

  const [domain, setDomain] = useState("general");

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [page] = useState(1);
  const [limit] = useState(10);
  const [results, setResults] = useState<Job[]>([]);

  const timeout = useRef<number | undefined>(undefined);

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

  useEffect(handleSearch, [search, page, limit, setParams]);
  useEffect(() => {
    const handleFetch = async () => {
      try {
        setLoading(true);
        setResults([]);

        const { data } = await axios.get(endpoints.base + "/api/jobs", {
          params: {
            page: params.get("page") || 1,
            limit: params.get("limit") || 10,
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

  const description =
    "<p><br></p>\n\n<p>Chief Commercial Officer (CCO)</p>\n\n<p><strong>Location:</strong> Lagos / Nigeria</p>\n\n<p><strong>Industry:</strong> Agri Business</p>\n\n<p><br></p>\n\n<p><strong>Role Overview</strong></p>\n\n<p>We are seeking a highly commercial and strategically driven Chief Commercial Officer (CCO) to join our growing agri-business platform in Nigeria. This is a critical leadership role responsible for driving commercial performance, profitability, and business expansion across the group’s agri and allied businesses.</p>\n\n<p><br></p>\n\n<p>The ideal candidate will combine strong financial and commercial capabilities with deep operational understanding of agri-business value chains. We are looking for a commercially astute leader — preferably a Chartered Accountant who has transitioned into a broader business leadership role — with the ability to drive profitable growth through sharp commercial judgement, analytical strength, and strong business partnering.</p>\n\n<p>The role will act as a strategic bridge between Group leadership and the operating business teams, with a mandate to strengthen commercial discipline, improve business performance, and support expansion across core agri verticals, including feed and related value-added businesses.</p>\n\n<p><br></p>\n\n<p><strong>Key Responsibilities</strong></p>\n\n<ul><li>Drive overall commercial strategy and business performance across agri-business verticals.</li><li>Lead profitability improvement initiatives through pricing optimization, cost management, margin enhancement, and strong P&amp;L oversight.</li><li>Partner closely with business heads and operating teams to improve commercial decision-making and financial discipline.</li><li>Support expansion and growth initiatives across agri value chains and related businesses.</li><li>Develop and implement commercial frameworks around costing, procurement economics, contribution analysis, product profitability, and working capital optimization.</li><li>Oversee annual budgeting, forecasting, business planning, and performance analytics.</li><li>Provide strategic commercial insights to support operational efficiency and scalable business growth.</li><li>Evaluate market opportunities, customer profitability, product positioning, and route-to-market effectiveness.</li><li>Work closely with procurement, supply chain, sales, operations, and finance teams to improve commercial outcomes.</li><li>Strengthen performance management systems and drive accountability across business functions.</li><li>Support leadership in evaluating investments, expansion opportunities, and business transformation initiatives.</li></ul>\n\n<p>Candidate Profile</p>\n\n<ul><li>Chartered Accountant (CA) or equivalent finance qualification preferred.</li><li>15+ years of leadership experience across commercial finance, agri-business operations, business management, or P&amp;L leadership roles.</li><li>Strong exposure to agri-business sectors such as commodities, edible oils, food processing, or related agricultural value chains.</li><li>Exposure to branded agri or FMCG-linked businesses will be advantageous.</li><li>Strong commercial orientation with the ability to move beyond traditional finance responsibilities into broader business leadership.</li><li>Exceptional numerical, analytical, and commercial calculation capability.</li><li>Proven ability to drive profitability, business growth, and commercial transformation.</li><li>Experience operating in emerging markets or entrepreneurial business environments preferred.</li><li>Strong leadership, stakeholder management, and cross-functional collaboration skills.</li></ul>\n\n<p><br></p>\n\n<p>Preferred Attributes</p>\n\n<ul><li>Strong business and commercial instincts.</li><li>High ownership mindset with hands-on execution capability.</li><li>Ability to make quick and commercially sound decisions.</li><li>Strong analytical and problem-solving capability.</li><li>Comfortable operating in fast-paced and evolving environments.</li><li>Entrepreneurial and growth-oriented mindset.</li></ul>\n\n<p><br>&lt;</p>";

  return (
    <div className="flex flex-col gap-4 p-10">
      <section className="inline-flex gap-4 p-4 w-full border-b border-gray-300">
        <CiSearch size={28} />
        <input
          placeholder="Search"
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

            {results.map((item, index) => (
              <div
                key={index}
                className="inline-flex gap-4 items-center p-4 rounded-md"
                style={{ backgroundColor: index == 0 ? "#d1d5dc" : "" }}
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
                    {new Date(item.date_posted).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </section>
              </div>
            ))}
          </div>
        </section>
        <section className="flex flex-col gap-4 p-5 overflow-auto max-h-200">
          <div className="flex flex-col gap-4">
            <p className="text-xl font-semibold">Software Engineer</p>
            <p className="inline-flex gap-4 items-center">
              <span>CDS Global, Inc.</span>
              <span className="aspect-square h-1 bg-black rounded-full"></span>
              <span>Austin, US-TX</span>
            </p>
            <p>Posted 3 weeks ago</p>
            <section className="inline-flex gap-4">
              <button className="py-2 px-8 border border-blue-500 text-blue-500 rounded-md">
                Save
              </button>
              <button className="py-2 px-8 bg-blue-500 text-white rounded-md">
                Apply
              </button>
            </section>
          </div>
          <div className="grid grid-cols-3 *:p-4 *:not-first:border-l *:border-y *:border-gray-300">
            <section className="flex flex-col gap-3">
              <p>Job</p>
              <ul>
                <li>8 applicants</li>
                <li>Mid-Senior Level</li>
              </ul>
            </section>
            <section className="flex flex-col gap-3">
              <p>Company</p>
              <ul>
                <li>Offpista Ltd</li>
                <li>Remote</li>
              </ul>
            </section>
            <section className="flex flex-col gap-3">
              <p>Connections</p>
              <p>You have 0 connections at this company</p>
            </section>
          </div>
          <div className="grid grid-cols-3 gap-y-5 gap-x-16">
            <p className="col-span-3 text-xl">Job description</p>
            <section className="col-span-2 description">
              {ReactHtmlParser(description.replaceAll("<br>", ""))}
            </section>
            <section className="flex flex-col gap-10">
              <div>
                <p className="text-xl">Seniority Level</p>
                <p>Mid-Senior level</p>
              </div>
              <div>
                <p className="text-xl">Industry</p>
                <p>Agri Business</p>
              </div>
              <div>
                <p className="text-xl">Employment Type</p>
                <p>Full-time</p>
              </div>
            </section>
          </div>
        </section>
      </div>
    </div>
  );
};
