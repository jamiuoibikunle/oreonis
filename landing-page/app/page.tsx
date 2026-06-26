import { Boxed } from "@/components/boxed";
import { Switch } from "@/components/switch";
import { base } from "@/config/links";
import Image from "next/image";
import Link from "next/link";
import { BsBriefcase } from "react-icons/bs";
import { CiBellOn, CiClock2, CiLocationArrow1 } from "react-icons/ci";
import { RiGeminiFill } from "react-icons/ri";

export default function Home() {
  return (
    <div>
      <div className="ring-background" />
      <Hero />
      <Stats />
      <Features />
      <Trial />
      <FAQs />
    </div>
  );
}

function FAQs() {
  return (
    <div className="p-[10vw] bg-radial-[at_100%_0%] from-purple-200 to-orange-100">
      <div className="flex flex-col gap-10 items-center w-full max-w-200 mx-auto">
        <h2>Frequently Asked Questions</h2>
        <p className="w-full max-w-140 text-center">
          Onboard your own talent pool to Oreonis, invite them to projects, sign
          contracts and kick the projects simpler than ever.
        </p>
        <div>
          {[
            {
              question: "Is the platform really free?",
              answer:
                "Yes. You can browse jobs, create your profile, apply to jobs, and track your applications completely free. Premium features will be available as optional upgrades.",
            },
            {
              question: "What do the paid plans include?",
              answer:
                "Our upcoming paid plans will include AI-powered tools, advanced job matching, resume optimization, interview preparation, and other features designed to improve your chances of getting hired.",
            },
            {
              question: "Can I cancel my subscription anytime?",
              answer:
                "Absolutely. If you subscribe to a paid plan in the future, you can cancel at any time. You'll continue to have access until the end of your billing period.",
            },
            {
              question: "How does AI job matching work?",
              answer:
                "Our AI analyzes your profile, skills, experience, and preferences to recommend jobs that best fit your background, helping you spend less time searching and more time applying.",
            },
            {
              question: "When will the premium plans be available?",
              answer:
                "We're actively building them. Join for free today, and we'll let you know as soon as premium features are ready.",
            },
          ].map(({ question, answer }, index) => (
            <div key={index} className="overflow-clip">
              <label className="inline-flex justify-between items-center py-5 peer group w-full">
                <input
                  type="checkbox"
                  name={`faq[${index}]`}
                  className="hidden"
                />
                <span className="font-semibold">{question}</span>
                <div className="size-6 rounded-full bg-white/50 group-has-checked:bg-purple-300 group-has-checked:rotate-45 text-xl flex items-center justify-center transition-all duration-500">
                  +
                </div>
              </label>
              <p className="max-h-0 peer-has-checked:max-h-92 peer-has-checked:pb-5 transition-all duration-500 opacity-75">
                {answer}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Trial() {
  return (
    <div className="relative px-[10vw]">
      <section className="p-20 flex flex-col gap-4">
        <Boxed />
        <h2 className="w-full max-w-140">
          Supercharge Your Networking With AI-Powered Connections
        </h2>
        <p className="w-full max-w-100">
          Leverage AI to connect with the right people. get referrals, and
          accelerate your job search
        </p>
        <div className="w-20 relative h-1.5 bg-gray-200 rounded-full overflow-clip">
          <span className="absolute h-full w-1/2 bg-purple-300 rounded-full"></span>
        </div>
        <div className="inline-flex gap-4 items-center justify-between">
          <aside className="inline-grid grid-cols-4 gap-4 items-center">
            <input
              type="text"
              name="title"
              id="title"
              placeholder="Job Title"
            />
            <input
              type="text"
              name="model"
              id="model"
              placeholder="Work model"
            />
            <input type="text" name="city" id="city" placeholder="City" />
            <select name="experience" id="experience" defaultValue="" required>
              <option value="" disabled>
                Experience level
              </option>
              <option value="entry-level">Entry level</option>
              <option value="senior-level">Senior level</option>
            </select>
          </aside>
          <button className="solid">Search</button>
        </div>
      </section>
    </div>
  );
}

function Features() {
  return (
    <div className="flex flex-col">
      <section className="flex flex-col gap-5 items-center p-20">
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
      <section className="relative grid grid-cols-5 gap-10 py-20 px-[10vw]">
        <div className="torus top-1/3" />
        <div className="torus bottom-1/3" />

        <div className="col-span-3 p-10 pb-36 border border-gray-300 rounded-xl grid grid-cols-1 gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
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
                  <p className="font-semibold">{role}</p>
                  <p className="w-full inline-flex justify-between">
                    <span>{company}</span>
                    <span>{time}</span>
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
        <div className="col-span-2 p-10 pb-36 border border-gray-300 rounded-xl grid grid-cols-2 gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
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
                className="h-6 w-auto"
              />
              <span className="font-semibold">{company}</span>
            </section>
          ))}
        </div>
        <div className="col-span-2 p-10 pb-36 border border-gray-300 rounded-xl flex flex-col gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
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
        <div className="col-span-3 p-10 pb-36 border border-gray-300 rounded-xl flex flex-col gap-4 bg-white/30 backdrop-blur-md overflow-clip h-100 shadow">
          <p className="col-span-2 font-semibold text-center">
            4. Filter by experience, compensation and more
          </p>
          <section className="w-full flex flex-col gap-4 p-5 rounded-md bg-white/25 backdrop-blur-2xl border border-gray-300 border-l-2 border-l-purple-300 shadow">
            <div className="inline-flex w-full justify-between">
              <p>Job Type</p>
              <span className="cursor-pointer">Reset All</span>
            </div>
            <hr className="text-gray-300" />
            <div className="inline-flex gap-4 justify-between">
              {["Full-time", "Part-time", "Internship", "Project basis"].map(
                (item, index) => (
                  <aside
                    key={"job-filter-type-" + index}
                    className="inline-flex items-center gap-4"
                  >
                    <input type="checkbox" name="filter-type" id={item} />
                    <label htmlFor={item}>{item}</label>
                  </aside>
                ),
              )}
            </div>
            <p className="pt-6">Salary Range</p>
            <hr className="text-gray-300" />
            <div className="inline-flex gap-4 justify-between">
              {["Under $50K", "$60K-$80K", "$80K-$120K", "$120K+"].map(
                (item, index) => (
                  <aside
                    key={"job-filter-salary-" + index}
                    className="inline-flex items-center gap-4"
                  >
                    <input type="checkbox" name="filter-salary" id={item} />
                    <label htmlFor={item}>{item}</label>
                  </aside>
                ),
              )}
            </div>
            <p className="pt-6">Experience Level</p>
            <hr className="text-gray-300" />
            <div className="inline-flex gap-4 justify-between">
              {["Entry level", "Senior level", "Principal", "Executive"].map(
                (item, index) => (
                  <aside
                    key={"job-filter-salary-" + index}
                    className="inline-flex items-center gap-4"
                  >
                    <input type="checkbox" name="filter-salary" id={item} />
                    <label htmlFor={item}>{item}</label>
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
    <div className="relative flex flex-col items-center gap-5 p-20">
      <Boxed key="hero" />

      <h1 className="w-full max-w-200 text-center">
        The Smarter Way to Fast-Track Your Career
      </h1>
      <p className="w-full max-w-160 text-center">
        From your next career move to your next big funding milestone - our
        intelligent algorithm connects you with the resources to succeed.
      </p>
      <section className="grid grid-cols-2 gap-5">
        <Link href={base} className="solid text-center">
          Try Now!
        </Link>
        <Link href={base} className="outlined text-center">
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

      <div className="relative flex items-center gap-40 p-20 w-fit max-w-full mx-auto">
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

        <div className="w-1/3 h-1/5 absolute inset-0 m-auto border-x-2 border-taupe-900/25"></div>
      </div>
    </div>
  );
}
