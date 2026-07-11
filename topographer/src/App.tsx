import { Route, Routes } from "react-router-dom";
import { Jobs } from "./views/Jobs";
import { Auth } from "./views/Auth";
import { Job } from "./views/Job";
import { Login } from "./views/auth/Login";
import { Signup } from "./views/auth/Signup";
import { ToastContainer } from "react-toastify";

const App = () => {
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
        </Routes>
      </div>
      <ToastContainer />
    </div>
  );
};

export default App;
