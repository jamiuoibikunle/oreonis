import axios from "axios";
import { useState } from "react";
import { FaFacebookF, FaLinkedinIn, FaMeta, FaXTwitter } from "react-icons/fa6";
import { Link, useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import { endpoints } from "../../endpoints";

export const Signup = () => {
  const navigate = useNavigate();

  const handleToast = () =>
    toast("Social login is coming soon", { position: "bottom-left" });

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SubmitEvent) => {
    try {
      e.preventDefault();

      setLoading(true);

      const { data } = await axios.post(
        endpoints.base + "/api/v1/auth/signup",
        {
          first_name: firstName,
          last_name: lastName,
          email: email,
          password: password,
        },
      );

      toast.info(data.message, {
        position: "bottom-left",
        autoClose: 2000,
        onClose: () => navigate("/auth/login"),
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

  return (
    <div className="flex-1 bg-white flex items-center justify-center py-20">
      <div className="flex flex-col gap-5 items-center w-full max-w-140">
        <p className="text-2xl font-light">Sign up to Oreonis</p>
        <p>
          Get tailored job recommendations. Already have an Oreonis account?{" "}
          <Link to="/auth/login" className="text-blue-600">
            Log in
          </Link>
        </p>
        <form onSubmit={handleSubmit} className="w-full grid grid-cols-2 gap-5">
          <label htmlFor="firstName" className="flex flex-col gap-4">
            <span>First name</span>
            <input
              onChange={(e) => setFirstName(e.target.value)}
              type="text"
              name="firstName"
              id="firstName"
              className="outline-none border border-gray-300 rounded-lg p-2 focus:border-2 focus:border-blue-500 duration-300"
            />
          </label>
          <label htmlFor="lastName" className="flex flex-col gap-4">
            <span>Last name</span>
            <input
              onChange={(e) => setLastName(e.target.value)}
              type="text"
              name="lastName"
              id="lastName"
              className="outline-none border border-gray-300 rounded-lg p-2 focus:border-2 focus:border-blue-500 duration-300"
            />
          </label>
          <label htmlFor="email" className="col-span-2 flex flex-col gap-4">
            <span>Email</span>
            <input
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              name="email"
              id="email"
              className="outline-none border border-gray-300 rounded-lg p-2 focus:border-2 focus:border-blue-500 duration-300"
            />
          </label>
          <label htmlFor="password" className="col-span-2 flex flex-col gap-4">
            <span>Password</span>
            <input
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              name="password"
              id="password"
              className="outline-none border border-gray-300 rounded-lg p-2 focus:border-2 focus:border-blue-500 duration-300"
            />
          </label>
          <button
            type="submit"
            className="col-span-2 bg-blue-500 w-full p-3 rounded-lg text-white inline-flex gap-5 items-center justify-center disabled:cursor-not-allowed disabled:opacity-50"
            disabled={loading}
          >
            <div
              className="size-4 border border-transparent border-l-white border-t-white rounded-full animate-spin"
              style={{ display: loading ? "block" : "none" }}
            ></div>
            <span>{loading ? "Processing" : "Sign up"}</span>
          </button>
        </form>
        <hr className="text-gray-300 w-full" />
        <p>Or continue with social accounts</p>
        <section className="inline-flex items-center gap-4 *:border *:border-blue-500 *:p-3 *:rounded-lg *:text-blue-500">
          <button onClick={handleToast} className="items-center justify-center">
            <FaMeta />
          </button>
          <button onClick={handleToast} className="items-center justify-center">
            <FaFacebookF />
          </button>
          <button onClick={handleToast} className="items-center justify-center">
            <FaLinkedinIn />
          </button>
          <button onClick={handleToast} className="items-center justify-center">
            <FaXTwitter />
          </button>
        </section>
      </div>
      <ToastContainer />
    </div>
  );
};
