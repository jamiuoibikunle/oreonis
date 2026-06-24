import { base } from "@/config/links";
import Link from "next/link";

export default function Home() {
  return (
    <div>
      <div className="ring-background" />
      <Hero />
      <Stats />
    </div>
  );
}

function Hero() {
  return (
    <div className="flex flex-col items-center gap-5 p-20 overflow-clip">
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
    <div className="relative flex items-center gap-40 p-20 w-fit max-w-full mx-auto">
      <section className="flex flex-col gap-4 items-center">
        <h2>24/7</h2>
        <p>Continuous Automated Job Hunting</p>
      </section>
      <section className="flex flex-col gap-4 items-center">
        <h2>Multi-Industry</h2>
        <p>Tailored Opportunities Just For You</p>
      </section>
      <section className="flex flex-col gap-4 items-center">
        <h2>Zero</h2>
        <p>Cost to Find Your Next Career Move</p>
      </section>

      <div className="w-1/3 h-1/5 absolute inset-0 m-auto border-x-2 border-taupe-900/25"></div>
    </div>
  );
}
