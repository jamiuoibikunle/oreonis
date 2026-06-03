import { Route, Routes } from "react-router-dom";
import { Jobs } from "./views/Jobs";
import { Auth } from "./views/Auth";
import { Job } from "./views/Job";

// const App = () => {
//   return (
//     <div>
//       <div className="flex lg:hidden h-dvh w-full items-center justify-center">
//         <p className="p-5 text-center">
//           Please use a desktop browser for now while we roll out support for
//           mobile devices
//         </p>
//       </div>
//       <div className="hidden lg:block h-dvh overflow-clip">
//         <Header />
//         <div className="flex-1 min-h-0">
//           <Jobs />
//         </div>
//       </div>
//     </div>
//   );
// };

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Jobs />} />
      <Route path="/jobs/:id" element={<Job />} />
      <Route path="/auth" element={<Auth />} />
    </Routes>
  );
};

export default App;
