import { Header } from "./components/Header";
import { Filter } from "./components/Filter";
import { Jobs } from "./views/Jobs";

const App = () => {
  return (
    <div className="">
      <Header />
      <Filter />
      <Jobs />
    </div>
  );
};

export default App;
