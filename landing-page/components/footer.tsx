import Link from "next/link";
import { FaFacebookF } from "react-icons/fa";
import { FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { RiArrowRightUpLongFill } from "react-icons/ri";

export const Footer = () => {
  return (
    <div className="flex flex-col items-center gap-5 bg-black text-white p-10 xl:p-16">
      <h1 className="w-full inline-flex gap-4 items-center">
        Let&apos;s Contact
        <div className="size-10 xl:size-14 rounded-full bg-purple-300 flex items-center justify-center">
          <RiArrowRightUpLongFill className="text-black w-1/2" />
        </div>
      </h1>
      <div className="w-full grid grid-cols-1 lg:grid-cols-5 xl:grid-cols-6 gap-10">
        <section className="col-span-2 xl:col-span-3 flex flex-col justify-start items-start gap-5">
          <h2>Oreonis</h2>
          <p className="w-full max-w-100">
            From your next career move to your next big funding milestone, start
            with AI-powered career matching today
          </p>
          <div className="flex items-center gap-5 *:duration-300">
            <Link
              href="https://facebook.com"
              className="size-10 bg-white/10 flex items-center justify-center rounded-md hover:bg-purple-300"
            >
              <FaFacebookF size={18} />
            </Link>
            <Link
              href="https://instagram.com"
              className="size-10 bg-white/10 flex items-center justify-center rounded-md hover:bg-purple-300"
            >
              <FaInstagram size={18} />
            </Link>
            <Link
              href="https://x.com"
              className="size-10 bg-white/10 flex items-center justify-center rounded-md hover:bg-purple-300"
            >
              <FaXTwitter size={18} />
            </Link>
            <Link
              href="https://linkedin.com"
              className="size-10 bg-white/10 flex items-center justify-center rounded-md hover:bg-purple-300"
            >
              <FaLinkedinIn size={18} />
            </Link>
          </div>
        </section>
        <section className="flex flex-col gap-5">
          <p className="font-semibold underline">Support</p>
          <Link href="/about">How it works</Link>
          <Link href="/about">Features</Link>
          <Link href="/about">Pricing</Link>
        </section>
        <section className="flex flex-col gap-5">
          <p className="font-semibold underline">Useful Links</p>
          <Link href="/about">About</Link>
          <Link href="/about">Blog</Link>
          <Link href="/about">Contact</Link>
        </section>
        <section className="flex flex-col gap-5">
          <p className="font-semibold underline">Terms</p>
          <Link href="/about">FAQs</Link>
          <Link href="/about">Terms & Conditions</Link>
        </section>
      </div>
    </div>
  );
};
