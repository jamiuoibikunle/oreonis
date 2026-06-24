import { base } from "@/config/links";
import Link from "next/link";
import React from "react";
import { FaCrown } from "react-icons/fa";
import { RiArrowRightUpLongFill } from "react-icons/ri";

export const Header = () => {
  return (
    <div className="px-10 py-3 flex items-center justify-between gap-32">
      <Link href="/" className="inline-flex gap-3 items-center">
        <span className="h-6 aspect-square bg-taupe-900 flex items-center justify-center text-white rounded-full">
          <FaCrown />
        </span>
        <span>Oreonis</span>
      </Link>
      <section className="flex items-center gap-16 *:not-first:opacity-50">
        <Link href="/">Home</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/pricing">Blog</Link>
        <Link href="/pricing">Contact</Link>
        <Link href="/pricing">For Recuiters</Link>
      </section>
      <section className="flex items-center gap-5">
        <Link href={base + "/auth/login"}>Sign In</Link>
        <Link href={base} className="inline-flex">
          <span className="bg-purple-300 py-2.5 px-5 rounded-full inline-flex items-center justify-center">
            Get Started
          </span>
          <span className="h-12 aspect-square bg-purple-300 rounded-full inline-flex items-center justify-center">
            <RiArrowRightUpLongFill />
          </span>
        </Link>
      </section>
    </div>
  );
};
