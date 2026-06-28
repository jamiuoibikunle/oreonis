import { Boxed } from "@/components/boxed";
import { Switch } from "@/components/switch";
import { base } from "@/config/links";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BsBriefcase } from "react-icons/bs";
import { CiBellOn, CiClock2, CiLocationArrow1 } from "react-icons/ci";
import { RiGeminiFill } from "react-icons/ri";

export const metadata: Metadata = {
  title: "Oreonis NG | Modernizing Job Search Experience",
  description: "Find Smarter Matches. Let AI Do the Scouting for You.",
  openGraph: {
    title: "Oreonis NG | Modernizing Job Search Experience",
    description: "Find Smarter Matches. Let AI Do the Scouting for You.",
    url: "https://www.oreonis.ng/",
  },
};

export default function Home() {
  return (
    <div>
      <div className="ring-background" />
      <Hero />
      <Stats />
      <Features />
      <Trial />
    </div>
  );
}

function Trial() {
  return (
    <div className="my-20 relative px-10 xl:px-[10vw]">
      <section className="py-10 lg:p-10 xl:p-20 flex flex-col gap-4">
        <Boxed />
        <h2 className="w-full xl:max-w-140 text-center lg:text-left">
          Supercharge Your Networking With AI-Powered Connections
        </h2>
        <p className="w-full max-w-100 text-center lg:text-left">
          Leverage AI to connect with the right people. get referrals, and
          accelerate your job search
        </p>
        <div className="w-20 relative h-1.5 bg-gray-200 rounded-full overflow-clip mx-auto xl:mx-0">
          <span className="absolute h-full w-1/2 bg-purple-300 rounded-full" />
        </div>
        <div className="inline-flex flex-col xl:flex-row gap-4 items-center justify-between">
          <aside className="inline-grid grid-cols-1 xl:grid-cols-4 gap-4 items-center w-full">
            <input
              type="text"
              name="title"
              id="title"
              placeholder="Job Title"
            />
            <select name="model" id="model">
              <option value="">Work model</option>
              <option value="onsite">Onsite</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
            </select>
            <input type="text" name="city" id="city" placeholder="City" />
            <select name="experience" id="experience" defaultValue="" required>
              <option value="" disabled>
                Experience level
              </option>
              <option value="entry-level">Entry level</option>
              <option value="senior-level">Senior level</option>
            </select>
          </aside>
          <button className="solid w-full xl:w-fit">Search</button>
        </div>
      </section>
    </div>
  );
}

function Features() {
  return (
    <div className="flex flex-col overflow-clip">
      <section className="flex flex-col gap-5 items-center py-16 px-10 xl:p-20">
        <RiGeminiFill className="text-purple-300" size={28} />
        <h2 className="w-full max-w-120 leading-snug text-center">
          Find Smarter Matches. Let AI Do the Scouting for You.
        </h2>
        <p className="w-full max-w-200 text-center">
          Skip the endless search. Let intelligent automation match your unique
          experience with the perfect career roles, academic scholarships, and
          funding grants.
        </p>
      </section>
      <section className="relative grid grid-cols-1 xl:grid-cols-5 gap-10 px-5 py-16 xl:py-20 xl:px-[10vw]">
        <div className="torus top-1/3" />
        <div className="torus bottom-1/3" />

        <div className="col-span-1 xl:col-span-3 p-5 xl:p-10 pb-36 border border-gray-300 rounded-xl grid grid-cols-1 gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
          <p className="font-semibold text-center">
            1. Get access to remote jobs with ultimate flexibility
          </p>
          {[
            {
              logo: "brands/slack.svg",
              company: "Slack Technologies",
              role: "UX Writer",
              time: "5 hours ago",
            },
            {
              logo: "brands/gitlab.svg",
              company: "Gitlab Inc.",
              role: "Sales Manager",
              time: "5 hours ago",
            },
            {
              logo: "brands/discord.svg",
              company: "Slack Technologies",
              role: "UX Writer",
              time: "5 hours ago",
            },
          ].map(({ logo, company, role, time }, index) => (
            <section
              key={"features-roles-" + index}
              className="row-start-2 col-start-1 col-span-1 flex flex-col gap-5 p-5 w-3/4 rounded-md bg-white/95 backdrop-blur-2xl border border-gray-300 border-l-2 border-l-purple-300 shadow before:content-[''] before:absolute before:size-full before:bg-purple-300/35 before:blur-[15rem] before:-z-1 before:inset-0 overflow-clip"
              style={{
                transform: `translate(${index * 8}rem, ${index * 5}rem)`,
                zIndex: index,
              }}
            >
              <div className="flex items-center gap-4">
                <aside className="shrink-0 size-10 bg-gray-200 flex items-center justify-center rounded-full p-2">
                  <Image
                    src={logo}
                    alt={company}
                    height={20}
                    width={20}
                    className="h-full w-auto"
                  />
                </aside>
                <aside className="w-full">
                  <p className="font-semibold line-clamp-1">{role}</p>
                  <p className="w-full inline-flex justify-between">
                    <span className="line-clamp-1">{company}</span>
                    <span className="line-clamp-1">{time}</span>
                  </p>
                </aside>
              </div>
              <hr className="text-gray-300" />
              <section className="inline-flex items-center justify-between gap-4">
                <p className="inline-flex gap-4 items-center">
                  <CiClock2 size={20} />
                  <span className="truncate">Full-time</span>
                </p>
                <p className="inline-flex gap-4 items-center">
                  <CiLocationArrow1 size={20} />
                  <span className="truncate">Remote</span>
                </p>
                <p className="inline-flex gap-4 items-center">
                  <BsBriefcase size={20} />
                  <span className="truncate">2 years experience</span>
                </p>
              </section>
            </section>
          ))}
        </div>
        <div className="col-span-1 xl:col-span-2 p-5 xl:p-10 pb-36 border border-gray-300 rounded-xl grid grid-cols-2 gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
          <p className="col-span-2 font-semibold text-center">
            2. Work with the best companies
          </p>
          {[
            {
              logo: "/brands/stripe.webp",
              company: "Stripe",
            },
            {
              logo: "/brands/asana.svg",
              company: "Asana",
            },
            {
              logo: "/brands/zapier.png",
              company: "Zapier",
            },
            {
              logo: "/brands/loom.svg",
              company: "Loom",
            },
            {
              logo: "/brands/zoom.svg",
              company: "Zoom",
            },
            {
              logo: "/brands/reddit.webp",
              company: "Reddit",
            },
            {
              logo: "/brands/meta.svg",
              company: "Meta",
            },
            {
              logo: "/brands/x.svg",
              company: "X",
            },
            {
              logo: "/brands/telegram.svg",
              company: "Telegram",
            },
            {
              logo: "/brands/linkedin.svg",
              company: "LinkedIn",
            },
          ].map(({ logo, company }, index) => (
            <section
              key={"features-roles-2-" + index}
              className="inline-flex items-center gap-5 p-5 rounded-md bg-white/25 backdrop-blur-2xl border border-gray-300 border-l-2 border-l-purple-300 shadow"
            >
              <Image
                src={logo}
                alt="company"
                height={20}
                width={20}
                className="h-4 xl:h-6 w-auto"
              />
              <span className="font-semibold truncate">{company}</span>
            </section>
          ))}
        </div>
        <div className="col-span-1 xl:col-span-2 p-5 xl:p-10 pb-36 border border-gray-300 rounded-xl flex flex-col gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
          <p className="col-span-2 font-semibold text-center">
            3. Get Notified
          </p>
          <section className="w-full flex flex-col gap-4 p-5 rounded-md bg-white/25 backdrop-blur-2xl border border-gray-300 border-l-2 border-l-purple-300 shadow">
            <div className="inline-flex gap-10">
              <aside>
                <p className="font-semibold">Get Job Recommendation</p>
                <p>
                  Email with personalized opportunities based on your profile
                </p>
              </aside>
              <Switch />
            </div>
            <hr className="text-gray-300" />
            <button className="notification w-full bg-purple-300 p-3 rounded-md">
              Save Settings
            </button>
          </section>
          <section>
            <p className="w-full inline-flex gap-4 items-center p-5 rounded-md bg-white/25 backdrop-blur-2xl border border-gray-300 border-l-2 border-l-orange-500 shadow">
              <CiBellOn size={25} />
              <span>Your CV was just viewed by a recruiter</span>
            </p>
          </section>
        </div>
        <div className="col-span-1 xl:col-span-3 p-5 xl:p-10 pb-36 border border-gray-300 rounded-xl flex flex-col gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
          <p className="col-span-2 font-semibold text-center">
            4. Filter by experience, compensation and more
          </p>
          <section className="w-full flex flex-col gap-4 p-5 rounded-md bg-white/25 backdrop-blur-2xl border border-gray-300 border-l-2 border-l-purple-300 shadow">
            <div className="inline-flex w-full justify-between">
              <p>Job Type</p>
              <span className="cursor-pointer">Reset All</span>
            </div>
            <hr className="text-gray-300" />
            <div className="inline-grid grid-cols-2 lg:grid-cols-4 gap-4 justify-between">
              {["Full-time", "Part-time", "Internship", "Project basis"].map(
                (item, index) => (
                  <aside
                    key={"job-filter-type-" + index}
                    className="inline-flex items-center gap-4"
                  >
                    <input type="checkbox" name="filter-type" id={item} />
                    <label htmlFor={item} className="line-clamp-1">
                      {item}
                    </label>
                  </aside>
                ),
              )}
            </div>
            <p className="pt-6">Salary Range</p>
            <hr className="text-gray-300" />
            <div className="inline-grid grid-cols-2 lg:grid-cols-4 gap-4 justify-between">
              {["Under $50K", "$60K-$80K", "$80K-$120K", "$120K+"].map(
                (item, index) => (
                  <aside
                    key={"job-filter-salary-" + index}
                    className="inline-flex items-center gap-4"
                  >
                    <input type="checkbox" name="filter-salary" id={item} />
                    <label htmlFor={item} className="line-clamp-1">
                      {item}
                    </label>
                  </aside>
                ),
              )}
            </div>
            <p className="pt-6">Experience Level</p>
            <hr className="text-gray-300" />
            <div className="inline-grid grid-cols-2 lg:grid-cols-4 gap-4 justify-between">
              {["Entry level", "Senior level", "Principal", "Executive"].map(
                (item, index) => (
                  <aside
                    key={"job-filter-salary-" + index}
                    className="inline-flex items-center gap-4"
                  >
                    <input type="checkbox" name="filter-salary" id={item} />
                    <label htmlFor={item} className="line-clamp-1">
                      {item}
                    </label>
                  </aside>
                ),
              )}
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

function Hero() {
  return (
    <div className="relative flex flex-col items-center gap-5 px-10 py-16 xl:p-20">
      <Boxed key="hero" />

      <h1 className="w-full max-w-200 text-center">
        The Smarter Way to Fast-Track Your Career
      </h1>
      <p className="w-full max-w-160 text-center">
        From your next career move to your next big funding milestone - our
        intelligent algorithm connects you with the resources to succeed.
      </p>
      <section className="grid grid-cols-2 gap-5">
        <Link href={base} className="solid text-center truncate">
          Try Now!
        </Link>
        <Link href={base} className="outlined text-center truncate">
          Go Premium
        </Link>
      </section>
    </div>
  );
}

function Stats() {
  return (
    <div className="relative flex items-center justify-center">
      <Boxed key="stats" />

      <div className="relative flex flex-col xl:flex-row items-center gap-20 xl:gap-40 py-16 px-10 xl:p-20 w-fit max-w-full mx-auto">
        <section className="flex flex-col gap-4 items-center">
          <h3>24/7</h3>
          <p>Continuous Automated Job Hunting</p>
        </section>
        <section className="flex flex-col gap-4 items-center">
          <h3>Multi-Industry</h3>
          <p>Tailored Opportunities Just For You</p>
        </section>
        <section className="flex flex-col gap-4 items-center">
          <h3>Zero</h3>
          <p>Cost to Find Your Next Career Move</p>
        </section>

        <div className="w-1/3 h-1/5 absolute inset-0 m-auto border-x-2 border-taupe-900/25 hidden xl:block"></div>
        <div className="h-1/3 w-1/5 absolute inset-0 m-auto border-y-2 border-taupe-900/25 block xl:hidden"></div>
      </div>
    </div>
  );
}
