"use client";

import { base } from "@/config/links";
import Link from "next/link";
import { FaCrown } from "react-icons/fa";
import { RiArrowRightUpLongFill } from "react-icons/ri";
import "@/styles/hamburger.min.css";
import { useEffect, useRef, useState } from "react";

export const Header = () => {
  const [isOpen, setIsOpen] = useState(false);
  const hamburger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      hamburger.current?.classList.add("is-active");
      window.document.body.style.overflow = "hidden";
    } else {
      hamburger.current?.classList.remove("is-active");
      window.document.body.style.overflow = "unset";
    }
  }, [isOpen]);

  return (
    <div className="px-5 xl:px-[10vw] py-3 flex items-center justify-between gap-32 sticky top-0 z-50 bg-radial from-white to-purple-50">
      <div
        className="fixed flex xl:hidden flex-col items-center justify-center gap-5 h-dvh w-dvw bg-purple-50 inset-0 z-50 transition-all duration-500 p-10 py-52"
        style={{ transform: isOpen ? "translateX(0%)" : `translateX(100%)` }}
      >
        <Link href="/">Home</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/blog">Blog</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/recruiters">For Recruiters</Link>
        <span className="flex-1"></span>
        <Link href="/recruiters">Sign In</Link>
        <Link href={base} className="solid">
          Get Started
        </Link>
      </div>

      <div className="flex flex-col xl:flex-row gap-5 w-full xl:items-center justify-between">
        <section className="flex items-center justify-between z-50">
          <Link href="/" className="inline-flex gap-3 items-center">
            <span className="h-6 aspect-square bg-taupe-900 flex items-center justify-center text-white rounded-full">
              <FaCrown />
            </span>
            <span>Oreonis</span>
          </Link>
          <button
            ref={hamburger}
            className="hamburger hamburger--collapse block xl:hidden"
            type="button"
            onClick={() => setIsOpen(!isOpen)}
          >
            <span className="hamburger-box">
              <span className="hamburger-inner"></span>
            </span>
          </button>
        </section>
        <section className="hidden xl:flex items-center gap-16 *:not-first:opacity-50">
          <Link href="/">Home</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/recruiters">For Recuiters</Link>
        </section>
        <section className="hidden xl:flex items-center gap-5">
          <Link href={base + "/auth/login"} className="truncate">
            Sign In
          </Link>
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
    </div>
  );
};
