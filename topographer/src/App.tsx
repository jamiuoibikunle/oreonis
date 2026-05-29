import { Header } from "./components/Header";
import { Jobs } from "./views/Jobs";

const App = () => {
  return (
    <div className="h-dvh overflow-clip">
      <Header />
      <div className="flex-1 min-h-0">
        <Jobs />
      </div>
    </div>
  );
};

export default App;
