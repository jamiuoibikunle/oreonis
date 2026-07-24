import { Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import axios from "axios";
import { Jobs } from "@/views/jobs/Jobs";
import { Auth } from "@/views/auth/Auth";
import { Job } from "@/views/jobs/Job";
import { Login } from "@/views/auth/Login";
import { Signup } from "@/views/auth/Signup";
import { Profile } from "@/views/profile/Profile";
import { Account } from "@/views/profile/tabs/Account";
import { Roles } from "@/views/profile/tabs/Roles";
import { Settings } from "@/views/profile/tabs/Settings";
import { endpoints } from "@/endpoints";
import { setToken, setUser } from "@/store/user";

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchAccount = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      const { data } = await axios.get(endpoints.base + "/api/v1/account", {
        headers: { Authorization: "Bearer " + token },
      });

      dispatch(
        setUser({
          firstName: data?.data?.first_name,
          lastName: data?.data?.last_name,
          email: data?.data?.email,
        }),
      );

      dispatch(setToken(token));
    };

    fetchAccount();
  }, [dispatch]);

  return (
    <div>
      <div className="flex lg:hidden h-dvh w-full items-center justify-center">
        <p className="p-5 text-center">
          Please use a desktop browser for now while we roll out support for
          mobile devices
        </p>
      </div>
      <div className="hidden lg:block">
        <Routes>
          <Route path="/" element={<Jobs />} />
          <Route path="/jobs/:id" element={<Job />} />
          <Route path="/auth" element={<Auth />}>
            <Route path="login" element={<Login />} />
            <Route path="signup" element={<Signup />} />
          </Route>
          <Route path="/profile" element={<Profile />}>
            <Route path="" element={<Account />} />
            <Route path="roles" element={<Roles />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </div>
      <ToastContainer />
    </div>
  );
};

export default App;
