import axios from "axios";
import { useState, type ChangeEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import { endpoints } from "../../endpoints";

export const Signup = () => {
  const navigate = useNavigate();

  const handleToast = () =>
    toast.info("Social login is coming soon", {
      position: "bottom-left",
      autoClose: 2500,
    });

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SubmitEvent) => {
    try {
      e.preventDefault();

      setLoading(true);

      const { data } = await axios.post(
        endpoints.base + "/api/v1/auth/signup",
        {
          first_name: form.firstName,
          last_name: form.lastName,
          email: form.email,
          password: form.password,
        },
      );

      toast.info(data.message, {
        position: "bottom-left",
        autoClose: 2000,
        onClose: () => {
          localStorage.setItem("token", data.token);
          navigate("/auth/login");
        },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message || err.message;
        toast.error(message, { position: "bottom-left" });
      }
    } finally {
      setLoading(false);
    }
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <div className="flex-1 flex items-center justify-center p-5 py-20 font-light">
      <div className="flex flex-col gap-6 items-center w-full max-w-140">
        <p className="text-2xl font-light text-center">
          Find Smarter Matches With Oreonis
        </p>
        <p className="text-center">
          Sign up to get tailored job recommendations
        </p>
        <form
          onSubmit={handleSubmit}
          className="w-full grid grid-cols-2 gap-5 bg-white/15 backdrop-blur-xs p-5 xl:p-10 rounded-lg [&>*:nth-child(n+3)]:col-span-2"
        >
          <input
            onChange={onChange}
            type="text"
            name="firstName"
            id="firstName"
            placeholder="First Name"
            className="outline-none border border-gray-300 text-black rounded-lg p-4 duration-300 bg-white"
          />
          <input
            onChange={onChange}
            type="text"
            name="lastName"
            id="lastName"
            placeholder="Last Name"
            className="outline-none border border-gray-300 text-black rounded-lg p-4 duration-300 bg-white"
          />
          <input
            onChange={onChange}
            type="email"
            name="email"
            id="email"
            placeholder="Email Address"
            className="outline-none border border-gray-300 text-black rounded-lg p-4 duration-300 bg-white"
          />
          <input
            onChange={onChange}
            type="password"
            name="password"
            id="password"
            placeholder="Password"
            className="outline-none border border-gray-300 text-black rounded-lg p-4 duration-300 bg-white"
          />
          <button
            type="submit"
            className="col-span-2 bg-brand-primary w-full p-4 rounded-lg text-white inline-flex gap-5 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50"
            disabled={loading}
          >
            <div
              className="size-4 border border-transparent border-l-white border-t-white rounded-full animate-spin"
              style={{ display: loading ? "block" : "none" }}
            ></div>
            <span>{loading ? "Processing" : "Create Account"}</span>
          </button>
          <p className="text-black inline-flex items-center justify-center gap-1">
            <span>Got an account already?</span>
            <Link to="/auth/login" className="text-white">
              Login
            </Link>
          </p>
          <p className="text-center text-black">Or continue with</p>
          <section className="inline-flex items-center justify-between gap-4 *:border *:border-blue-500 *:p-5 *:rounded-lg *:w-1/5 *:bg-white/25 *:backdrop-blur-md *:flex">
            <button
              onClick={handleToast}
              className="items-center justify-center"
            >
              <img src="/brands/google.webp" width={20} height={20} />
            </button>
            <button
              onClick={handleToast}
              className="items-center justify-center"
            >
              <img src="/brands/meta.webp" width={20} height={20} />
            </button>
            <button
              onClick={handleToast}
              className="items-center justify-center"
            >
              <img src="/brands/linkedin.webp" width={20} height={20} />
            </button>
            <button
              onClick={handleToast}
              className="items-center justify-center"
            >
              <img src="/brands/twitter.webp" width={20} height={20} />
            </button>
          </section>
          <p className="text-black text-center">
            By continuing, you acknowledge Oreonis' Privacy Policy
          </p>
        </form>
      </div>
      <ToastContainer />
    </div>
  );
};
